/// <reference types="vite-plugin-pwa/client" />
import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { readCachedTrip } from './sync/store';
import { App } from './ui/App';
import './ui/theme.css';

registerSW({ immediate: true });

render(<App initial={{ ...readCachedTrip(localStorage), stale: false }} />, document.getElementById('app')!);
