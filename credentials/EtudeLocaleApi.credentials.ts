import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class EtudeLocaleApi implements ICredentialType {
	name = 'etudeLocaleApi';

	displayName = 'Étude Locale API';

	icon: Icon = {
		light: 'file:../icons/etudelocale.svg',
		dark: 'file:../icons/etudelocale.dark.svg',
	};

	documentationUrl = 'https://github.com/etudelocale/n8n-nodes-etudelocale#credentials';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			placeholder: 'el_...',
			description:
				'Create a free key at <a href="https://etudelocale.fr/carte-isochrone/api/compte/" target="_blank">etudelocale.fr</a>',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	// The list of trades is free: with a key, it answers 401 when the key is unknown.
	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://etudelocale.fr/api/v1',
			url: '/activites',
			method: 'GET',
			// The host of the API refuses the default User-Agent of n8n.
			headers: { 'User-Agent': 'n8n-nodes-etudelocale' },
		},
	};
}
