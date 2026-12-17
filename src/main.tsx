/// <reference types="vite-plugin-pwa/client" />
import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { loadTrip } from './sync/store';
import { App } from './ui/App';
import './ui/theme.css';

registerSW({ immediate: true });

const initial = await loadTrip(fetch, localStorage);
render(<App initial={initial} />, document.getElementById('app')!);
