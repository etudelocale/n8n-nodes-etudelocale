import {
	NodeApiError,
	type IDataObject,
	type IExecuteSingleFunctions,
	type IN8nHttpFullResponse,
	type INodeExecutionData,
	type JsonObject,
} from 'n8n-workflow';

interface Feature {
	properties: IDataObject;
	geometry: { type: string; coordinates: unknown } | null;
}

const REASONS: Record<number, string> = {
	400: 'A parameter was refused',
	401: 'The API key is missing, unknown or revoked',
	402: 'Not enough credit for this call',
	404: 'Nothing was found at this location',
	422: 'This location or area cannot be calculated',
	429: 'Too many calls in a short time',
};

/** Turns a refusal of the API into a readable error. The API explains the reason in French, kept as the description. */
export async function checkResponse(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
	response: IN8nHttpFullResponse,
): Promise<INodeExecutionData[]> {
	if (response.statusCode < 400) return items;
	const body = (response.body ?? {}) as IDataObject;
	const wait = response.headers['retry-after'];
	throw new NodeApiError(this.getNode(), body as JsonObject, {
		httpCode: String(response.statusCode),
		message:
			(REASONS[response.statusCode] ?? 'The API could not answer') +
			(response.statusCode === 429 && wait ? `, try again in ${String(wait)} seconds` : ''),
		description: typeof body.erreur === 'string' ? body.erreur : undefined,
	});
}

/** One item per area or shop, instead of a GeoJSON collection. */
export async function splitFeatures(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	if (!this.getNodeParameter('simplify', true)) return items;
	const withGeometry = this.getNodeParameter('includeGeometry', false) as boolean;
	const areas = items.flatMap((item) =>
		((item.json.features ?? []) as unknown as Feature[]).map(({ properties, geometry }) => {
			const json: IDataObject = { ...properties };
			if (geometry?.type === 'Point') {
				const [longitude, latitude] = geometry.coordinates as [number, number];
				Object.assign(json, { latitude, longitude });
			} else if (withGeometry) {
				json.geometry = geometry as unknown as IDataObject;
			}
			return json;
		}),
	);
	// Same columns on every item: the area shared by several addresses has no address or minutes of its own.
	const columns = [...new Set(areas.flatMap((json) => Object.keys(json)))];
	return areas.map((json) => ({
		json: Object.fromEntries(columns.map((column) => [column, json[column] ?? null])),
	}));
}
