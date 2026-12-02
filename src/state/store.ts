import { configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import createSagaMiddleware from "redux-saga";
import data from "./dataSlice";
import connection from "./connectionSlice";
import ui from "./uiSlice";
import { writeRequested } from "./actions";
import rootSaga from "./sagas";

const sagaMiddleware = createSagaMiddleware();

export const store = configureStore({
  reducer: { data, connection, ui },
  middleware: (getDefault) =>
    getDefault({ serializableCheck: { ignoredActions: [writeRequested.type] } }).concat(sagaMiddleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

sagaMiddleware.run(rootSaga);
