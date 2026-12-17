/// <reference types="vite-plugin-pwa/client" />
import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';

registerSW({ immediate: true });

render(<div>Chengdu</div>, document.getElementById('app')!);
