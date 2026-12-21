import { handleSimulationMessage } from './simulation-handler.js';

self.onmessage = (event) => {
  handleSimulationMessage(event.data, (response) => {
    self.postMessage(response);
  });
};
