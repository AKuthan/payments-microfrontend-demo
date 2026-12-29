import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface User {
  name: string;
}

export interface AuthState {
  /** null while nobody is signed in */
  user: User | null;
}

const initialState: AuthState = {
  user: null,
};

// The login is fake: there is no server call and no token. Signing in only stores the name.
const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loggedIn(state, action: PayloadAction<User>) {
      state.user = { name: action.payload.name.trim() };
    },
    loggedOut(state) {
      state.user = null;
    },
  },
});

export const { loggedIn, loggedOut } = authSlice.actions;
export const authReducer = authSlice.reducer;
