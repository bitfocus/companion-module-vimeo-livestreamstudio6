export const DEFAULTS = { host: '127.0.0.1', port: 9923 }

export function getConfigFields() {
	return [
		{
			type: 'static-text',
			id: 'info',
			width: 12,
			label: 'Allow the connection in Livestream Studio',
			value:
				'In the settings of Livestream Studio, open Hardware Control and turn on "Allow Incoming Connections". Companion then appears under "Pending Connections". Click Allow.',
		},
		{
			type: 'textinput',
			id: 'host',
			label: 'Address of Livestream Studio',
			width: 8,
			default: DEFAULTS.host,
			minLength: 1,
		},
		{
			type: 'number',
			id: 'port',
			label: 'Port',
			description: 'Livestream Studio always uses 9923',
			width: 4,
			default: DEFAULTS.port,
			min: 1,
			max: 65535,
		},
		{
			type: 'checkbox',
			id: 'verbose',
			label: 'Log all messages',
			description: 'Shows what is sent and received in the debug log',
			width: 12,
			default: false,
		},
	]
}
