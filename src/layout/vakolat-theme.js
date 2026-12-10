export const vakolatPrimary = {
    name: 'vakolat',
    palette: {
        50: '#e7f6f1',
        100: '#c9eade',
        200: '#9bedd5',
        300: '#84d6bf',
        400: '#3aa88f',
        500: '#0F6E5B',
        600: '#076B58',
        700: '#005444',
        800: '#00382d',
        900: '#00261f',
        950: '#001510'
    }
}

export const vakolatPreset = {
    semantic: {
        primary: vakolatPrimary.palette,
        colorScheme: {
            light: {
                primary: {
                    color: '{primary.700}',
                    contrastColor: '#ffffff',
                    hoverColor: '{primary.600}',
                    activeColor: '{primary.800}'
                },
                highlight: {
                    background: '{primary.100}',
                    focusBackground: '{primary.200}',
                    color: '{primary.700}',
                    focusColor: '{primary.800}'
                }
            },
            dark: {
                primary: {
                    color: '{primary.300}',
                    contrastColor: '{primary.950}',
                    hoverColor: '{primary.200}',
                    activeColor: '{primary.100}'
                },
                highlight: {
                    background: 'color-mix(in srgb, {primary.300}, transparent 84%)',
                    focusBackground: 'color-mix(in srgb, {primary.300}, transparent 76%)',
                    color: 'rgba(255,255,255,.87)',
                    focusColor: 'rgba(255,255,255,.87)'
                }
            }
        }
    }
}
