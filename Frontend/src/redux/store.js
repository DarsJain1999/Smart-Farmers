import { configureStore } from '@reduxjs/toolkit';
import {
  authReducer,
  productsReducer,
  bidsReducer,
  messagesReducer,
  notificationsReducer
} from './slices';

const store = configureStore({
  reducer: {
    auth: authReducer,
    products: productsReducer,
    bids: bidsReducer,
    messages: messagesReducer,
    notifications: notificationsReducer
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export default store;
