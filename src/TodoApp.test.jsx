import { fireEvent, render, screen } from '@testing-library/react';
import { useAuth0 } from '@auth0/auth0-react';
import TodoApp from './TodoApp';

jest.mock('@auth0/auth0-react', () => ({
  useAuth0: jest.fn(),
}));

test('starts a single Auth0 signup redirect when creating an account', () => {
  const loginWithRedirect = jest.fn(() => Promise.resolve());
  useAuth0.mockReturnValue({
    error: null,
    getAccessTokenSilently: jest.fn(),
    isAuthenticated: false,
    isLoading: false,
    loginWithRedirect,
    logout: jest.fn(),
    user: null,
  });

  render(<TodoApp hasuraUrl="https://example.test/graphql" />);

  const createAccountButton = screen.getByRole('button', { name: 'Create account' });
  fireEvent.click(createAccountButton);
  fireEvent.click(createAccountButton);

  expect(loginWithRedirect).toHaveBeenCalledTimes(1);
  expect(loginWithRedirect).toHaveBeenCalledWith({
    authorizationParams: { screen_hint: 'signup' },
  });
});
