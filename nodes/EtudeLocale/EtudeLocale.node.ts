import {
	NodeConnectionTypes,
	type INodeType,
	type INodeTypeDescription,
	type INodePropertyRouting,
} from 'n8n-workflow';
import { fields } from './fields';
import { checkResponse, splitFeatures } from './output';
import { USER_AGENT } from './userAgent';

const get = (url: string): INodePropertyRouting => ({
	request: { method: 'GET', url },
	output: { postReceive: [checkResponse] },
});
const getFeatures = (url: string, method: 'GET' | 'POST' = 'GET'): INodePropertyRouting => ({
	request: { method, url },
	output: { postReceive: [checkResponse, splitFeatures] },
});

export class EtudeLocale implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Étude Locale',
		name: 'etudeLocale',
		icon: {
			light: 'file:../../icons/etudelocale.svg',
			dark: 'file:../../icons/etudelocale.dark.svg',
		},
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Get isochrones with their residents, shops around an address and trade figures in France',
		defaults: {
			name: 'Étude Locale',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'etudeLocaleApi', required: true }],
		requestDefaults: {
			baseURL: 'https://etudelocale.fr/api/v1',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
				'User-Agent': USER_AGENT,
			},
			ignoreHttpStatusErrors: true,
			timeout: 180000,
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Area', value: 'area' },
					{ name: 'Shop', value: 'shop' },
					{ name: 'Trade', value: 'trade' },
				],
				default: 'area',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['area'] } },
				options: [
					{
						name: 'Compare Addresses',
						value: 'compare',
						action: 'Compare the areas of several addresses',
						description:
							'Draw the areas of two to eight addresses and count each resident once',
						routing: getFeatures('/croisement'),
					},
					{
						name: 'Get Isochrone',
						value: 'isochrone',
						action: 'Get the isochrone of an address',
						description: 'Get the areas reached from an address in a given time, with their residents',
						routing: getFeatures('/isochrone'),
					},
					{
						name: 'Get Population of a Polygon',
						value: 'getPopulation',
						action: 'Get the population of a polygon',
						description: 'Count the residents of an area that you drew',
						routing: getFeatures('/zone', 'POST'),
					},
				],
				default: 'isochrone',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['shop'] } },
				options: [
					{
						name: 'Find Around an Address',
						value: 'findShops',
						action: 'Find shops around an address',
						description: 'List the shops of one or more trades, nearest first',
						routing: getFeatures('/commerces'),
					},
					{
						name: 'Get Openings and Closures',
						value: 'getMovements',
						action: 'Get shop openings and closures',
						description: 'List the shops opened and closed around an address since a date',
						routing: getFeatures('/mouvements'),
					},
				],
				default: 'findShops',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['trade'] } },
				options: [
					{
						name: 'Get Benchmarks',
						value: 'getBenchmarks',
						action: 'Get the benchmarks of a trade',
						description: 'Get density, survival, median revenue and net income',
						routing: get('/reperes'),
					},
					{
						name: 'Get Many',
						value: 'getMany',
						action: 'Get many trades',
						description: 'List the trades and their IDs, free of charge',
						routing: {
							request: { method: 'GET', url: '/activites' },
							output: {
								postReceive: [
									checkResponse,
									{ type: 'rootProperty', properties: { property: 'activites' } },
								],
							},
						},
					},
					{
						name: 'Get Sale Prices',
						value: 'getSalePrices',
						action: 'Get the sale prices of a trade',
						description: 'Get the median price of businesses sold, from official notices',
						routing: get('/prix-fonds'),
					},
				],
				default: 'getSalePrices',
			},
			...fields,
		],
	};
}
