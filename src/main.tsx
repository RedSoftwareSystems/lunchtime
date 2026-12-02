import { createRoot } from "react-dom/client";
import "./i18n";
import { Provider } from "react-redux";
import App from "./App";
import { store } from "./state/store";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <Provider store={store}>
    <App />
  </Provider>,
);
