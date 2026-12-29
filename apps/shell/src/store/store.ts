import { configureStore } from '@reduxjs/toolkit';
import { api } from '@demo/shared';
import { authReducer } from './authSlice';

// The one Redux store of the application. It is created by the shell.
// The RTK Query cache (`api.reducer`) lives here, so data fetched by one remote is
// available to the other and both see the same cache invalidations.
export const store = configureStore({
  reducer: {
    auth: authReducer,
    [api.reducerPath]: api.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
