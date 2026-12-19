import type { INodeProperties, INodePropertyOptions, INodePropertyRouting } from 'n8n-workflow';

const yesNo = (property: string): INodePropertyRouting => ({
	send: { type: 'query', property, value: '={{ $value ? "oui" : "non" }}' },
});
const query = (property: string): INodePropertyRouting => ({
	send: { type: 'query', property },
});

const AREA = ['isochrone', 'compare'];
const SHOP = ['findShops', 'getMovements'];
const TRADE = ['getSalePrices', 'getBenchmarks'];

const travelModes: INodePropertyOptions[] = [
	{ name: 'By Bike', value: 'velo' },
	{ name: 'By Car', value: 'voiture' },
	{ name: 'By Public Transport', value: 'transports' },
	{ name: 'On Foot', value: 'pied' },
];

const tradeList: INodeProperties['typeOptions'] = {
	loadOptions: {
		routing: {
			request: { method: 'GET', url: '/activites' },
			output: {
				postReceive: [
					{ type: 'rootProperty', properties: { property: 'activites' } },
					{
						type: 'setKeyValue',
						properties: { name: '={{$responseItem.nom}}', value: '={{$responseItem.id}}' },
					},
					{ type: 'sort', properties: { key: 'name' } },
				],
			},
		},
	},
};

/** Where: an address or coordinates. */
const locationFields: INodeProperties[] = [
	{
		displayName: 'Location',
		name: 'locationType',
		type: 'options',
		options: [
			{ name: 'Address', value: 'address' },
			{ name: 'Coordinates', value: 'coordinates' },
		],
		default: 'address',
		displayOptions: { show: { operation: ['isochrone', ...SHOP] } },
	},
	{
		displayName: 'Address',
		name: 'address',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. 12 rue Saint-Aubin, Angers',
		description: 'Street number, street and town or postcode, in mainland France',
		displayOptions: {
			show: { operation: ['isochrone', ...SHOP], locationType: ['address'] },
		},
		routing: query('adresse'),
	},
	{
		displayName: 'Latitude',
		name: 'latitude',
		type: 'number',
		required: true,
		typeOptions: { numberPrecision: 6 },
		default: 0,
		description: 'In decimal degrees (WGS 84)',
		displayOptions: {
			show: { operation: ['isochrone', ...SHOP], locationType: ['coordinates'] },
		},
		routing: query('lat'),
	},
	{
		displayName: 'Longitude',
		name: 'longitude',
		type: 'number',
		required: true,
		typeOptions: { numberPrecision: 6 },
		default: 0,
		description: 'In decimal degrees (WGS 84)',
		displayOptions: {
			show: { operation: ['isochrone', ...SHOP], locationType: ['coordinates'] },
		},
		routing: query('lon'),
	},
];

const areaFields: INodeProperties[] = [
	{
		displayName: 'Travel Modes',
		name: 'modes',
		type: 'multiOptions',
		required: true,
		options: travelModes,
		default: ['pied'],
		displayOptions: { show: { operation: ['isochrone'] } },
		routing: {
			send: { type: 'query', property: 'modes', value: '={{ $value.join(",") }}' },
		},
	},
	{
		displayName: 'Minutes',
		name: 'minutes',
		type: 'string',
		required: true,
		default: '10',
		placeholder: 'e.g. 5,10,15',
		description:
			'One or more travel times separated by commas, from 1 to 60 minutes, or up to 180 by car only. Each mode and time gives one area.',
		displayOptions: { show: { operation: ['isochrone'] } },
		routing: query('minutes'),
	},
	{
		displayName: 'Addresses',
		name: 'addresses',
		type: 'string',
		required: true,
		typeOptions: { rows: 4 },
		default: '',
		placeholder: '12 rue Saint-Aubin, Angers\n1 place de la Gare, Angers',
		description: 'Two to eight addresses in mainland France, one per line',
		displayOptions: { show: { operation: ['compare'] } },
		routing: {
			send: {
				type: 'query',
				property: 'adresses',
				value: '={{ $value.split("\\n").map((a) => a.trim()).filter((a) => a).join("|") }}',
			},
		},
	},
	{
		displayName: 'Polygon',
		name: 'polygon',
		type: 'json',
		required: true,
		default:
			'{\n  "type": "Polygon",\n  "coordinates": [[[-0.56, 47.466], [-0.549, 47.466], [-0.549, 47.4735], [-0.56, 47.4735], [-0.56, 47.466]]]\n}',
		description: 'A GeoJSON Polygon, with longitude first',
		displayOptions: { show: { operation: ['getPopulation'] } },
		routing: {
			request: {
				body: '={{ typeof $value === "string" ? JSON.parse($value) : $value }}',
			},
		},
	},
];

const shopFields: INodeProperties[] = [
	{
		displayName: 'Trade Names or IDs',
		name: 'trades',
		type: 'multiOptions',
		required: true,
		typeOptions: tradeList,
		default: [],
		description:
			'One to ten trades. Choose from the list, or specify IDs using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		displayOptions: { show: { operation: SHOP } },
		routing: {
			send: {
				type: 'query',
				property: 'activite',
				value: '={{ Array.isArray($value) ? $value.join(",") : $value }}',
			},
		},
	},
	{
		displayName: 'Within',
		name: 'within',
		type: 'options',
		options: [
			{ name: 'Radius', value: 'radius', description: 'A distance as the crow flies' },
			{ name: 'Travel Time', value: 'time', description: 'The area reached in a given time' },
		],
		default: 'radius',
		displayOptions: { show: { operation: SHOP } },
	},
	{
		displayName: 'Radius (Metres)',
		name: 'radius',
		type: 'number',
		typeOptions: { minValue: 50, maxValue: 5000 },
		default: 500,
		description: 'From 50 to 5,000 metres',
		displayOptions: { show: { operation: SHOP, within: ['radius'] } },
		routing: query('rayon'),
	},
];

/** A single mode and a single time: shops within a travel time, and the comparison of addresses. */
const singleTravelFields: INodeProperties[] = [
	{ operation: SHOP, within: ['time'] },
	{ operation: ['compare'] },
].flatMap((show): INodeProperties[] => [
	{
		displayName: 'Travel Mode',
		name: 'mode',
		type: 'options',
		options: travelModes,
		default: 'pied',
		displayOptions: { show },
		routing: query('mode'),
	},
	{
		displayName: 'Minutes',
		name: 'travelTime',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 180 },
		default: 10,
		description: 'From 1 to 60 minutes, or up to 180 by car',
		displayOptions: { show },
		routing: query('minutes'),
	},
]);

const movementFields: INodeProperties[] = [
	{
		displayName: 'Since',
		name: 'since',
		type: 'dateTime',
		default: '',
		description:
			'First day of the period, up to three years back. Leave empty for the last twelve months.',
		displayOptions: { show: { operation: ['getMovements'] } },
		routing: {
			send: {
				type: 'query',
				property: 'depuis',
				value: '={{ $value ? $value.toString().slice(0, 10) : undefined }}',
			},
		},
	},
	{
		displayName: 'Show',
		name: 'movementType',
		type: 'options',
		options: [
			{ name: 'Closures', value: 'fermetures' },
			{ name: 'Openings', value: 'ouvertures' },
			{ name: 'Openings and Closures', value: 'tous' },
		],
		default: 'tous',
		displayOptions: { show: { operation: ['getMovements'] } },
		routing: query('type'),
	},
];

const limitFields: INodeProperties[] = [
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 500 },
		default: 50,
		description: 'Max number of results to return',
		hint: 'Each started group of 20 rows is charged',
		displayOptions: { show: { operation: SHOP } },
		routing: query('limite'),
	},
];

const tradeFields: INodeProperties[] = [
	{
		displayName: 'Trade Name or ID',
		name: 'trade',
		type: 'options',
		required: true,
		typeOptions: tradeList,
		default: '',
		description:
			'Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>',
		displayOptions: { show: { operation: TRADE } },
		routing: query('activite'),
	},
	{
		displayName: 'Department',
		name: 'department',
		type: 'string',
		default: '',
		placeholder: 'e.g. 49',
		description:
			'Code of a French department, such as 49, 2A or 75. Leave empty for the whole of France.',
		displayOptions: { show: { operation: TRADE } },
		routing: {
			send: { type: 'query', property: 'departement', value: '={{ $value || undefined }}' },
		},
	},
];

const outputFields: INodeProperties[] = [
	{
		displayName: 'Simplify',
		name: 'simplify',
		type: 'boolean',
		default: true,
		description:
			'Whether to return a simplified version of the response instead of the raw data',
		hint: 'Turn off to receive the full GeoJSON collection, with its totals, dates and sources',
		displayOptions: { show: { operation: [...AREA, 'getPopulation', ...SHOP] } },
	},
	{
		displayName: 'Include Geometry',
		name: 'includeGeometry',
		type: 'boolean',
		default: false,
		description: 'Whether to add the outline of each area, as a GeoJSON geometry',
		displayOptions: { show: { operation: [...AREA, 'getPopulation'], simplify: [true] } },
	},
];

const optionFields: INodeProperties[] = [
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add option',
		default: {},
		displayOptions: { show: { operation: ['isochrone', 'getPopulation'] } },
		options: [
			{
				displayName: 'Avoid Motorways',
				name: 'avoidMotorways',
				type: 'boolean',
				default: false,
				description: 'Whether to avoid motorways, by car',
				displayOptions: { show: { '/operation': ['isochrone'] } },
				routing: {
					send: { type: 'query', property: 'autoroutes', value: '={{ $value ? "non" : "oui" }}' },
				},
			},
			{
				displayName: 'Count a Trade Name or ID',
				name: 'countTrade',
				type: 'options',
				typeOptions: tradeList,
				default: '',
				description:
					'Adds the number of shops of this trade in each area, as a paid option. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
				routing: query('activite'),
			},
			{
				displayName: 'Departure Time',
				name: 'departure',
				type: 'string',
				default: '08:30',
				description: 'By public transport, from 05:00 to 22:45 in quarters of an hour',
				displayOptions: { show: { '/operation': ['isochrone'] } },
				routing: query('depart'),
			},
			{
				displayName: 'Direction',
				name: 'direction',
				type: 'options',
				options: [
					{ name: 'From the Location', value: 'depart' },
					{ name: 'To the Location', value: 'arrivee' },
				],
				default: 'depart',
				displayOptions: { show: { '/operation': ['isochrone'] } },
				routing: query('sens'),
			},
			{
				displayName: 'Households and Living Standard',
				name: 'demographics',
				type: 'boolean',
				default: false,
				description:
					'Whether to add households and the average standard of living to each area, as a paid option',
				routing: yesNo('demographie'),
			},
			{
				displayName: 'Residents by Age and Housing',
				name: 'residentDetail',
				type: 'boolean',
				default: false,
				description:
					'Whether to add the share of residents by age, household and housing to each area, as a paid option',
				routing: yesNo('detail'),
			},
			{
				displayName: 'Traffic',
				name: 'traffic',
				type: 'options',
				options: [
					{ name: 'Daytime', value: 'journee' },
					{ name: 'Free Flowing', value: 'fluide' },
					{ name: 'Rush Hour', value: 'pointe' },
				],
				default: 'fluide',
				description: 'By car, an estimate drawn from local bus timetables',
				displayOptions: { show: { '/operation': ['isochrone'] } },
				routing: query('trafic'),
			},
		],
	},
];

export const fields: INodeProperties[] = [
	...shopFields.slice(0, 1),
	...locationFields,
	...areaFields,
	...shopFields.slice(1),
	...singleTravelFields,
	...movementFields,
	...limitFields,
	...tradeFields,
	...outputFields,
	...optionFields,
];
