import { score } from "./score";
self.onmessage = ({ data: { left, right, rate } }) => {
  self.postMessage(score(left, right, rate));
};
