import { authReducer, loggedIn, loggedOut, type AuthState } from './authSlice';

describe('authSlice', () => {
  it('starts with nobody signed in', () => {
    expect(authReducer(undefined, { type: '@@INIT' })).toEqual({ user: null });
  });

  it('stores the user on login', () => {
    const state = authReducer({ user: null }, loggedIn({ name: 'Deniz' }));
    expect(state.user).toEqual({ name: 'Deniz' });
  });

  it('trims the user name', () => {
    const state = authReducer({ user: null }, loggedIn({ name: '  Deniz  ' }));
    expect(state.user?.name).toBe('Deniz');
  });

  it('clears the user on logout', () => {
    const signedIn: AuthState = { user: { name: 'Deniz' } };
    expect(authReducer(signedIn, loggedOut())).toEqual({ user: null });
  });
});
