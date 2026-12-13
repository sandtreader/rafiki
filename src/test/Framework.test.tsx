import React from 'react';
import { render, cleanup, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import Framework from '../lib/Framework';
import FakeAuthenticationProvider from '../lib/FakeAuthenticationProvider';
import MenuStructure from '../lib/MenuStructure';
import StaticMenuProvider from '../lib/StaticMenuProvider';
import SessionState from '../lib/SessionState';
import { exampleMenu } from '../test/ExampleMenuStructure';

afterEach(() => cleanup());

const providers = {
  authProvider: new FakeAuthenticationProvider(),
  menuProvider: new StaticMenuProvider(exampleMenu),
};

const logIn = async () => {
  await userEvent.type(screen.getByLabelText(/User name/), 'admin');
  await userEvent.type(screen.getByLabelText(/Password/), 'admin');
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
};

test('it renders headerStatus in the app bar, passing the session', async () => {
  const headerStatus = (session?: SessionState) => (
    <span>{session?.loggedIn ? `Hello ${session.userName}` : 'Nobody'}</span>
  );
  render(
    <Framework {...providers} title="Test App" headerStatus={headerStatus} />,
  );

  // Logged out: rendered with no session
  const banner = screen.getByRole('banner'); // the AppBar header
  expect(banner).toHaveTextContent('Nobody');

  await logIn();
  expect(screen.getByRole('banner')).toHaveTextContent('Hello Joe Admin');
});

test('it renders no extra header content when the prop is absent', () => {
  render(<Framework {...providers} title="Test App" />);
  expect(screen.getByRole('banner')).toHaveTextContent(/^Test App$/);
});

test('it passes a logOut action to headerStatus which logs out', async () => {
  const headerStatus = (session?: SessionState, logOut?: () => void) =>
    session?.loggedIn && (
      <button onClick={() => logOut?.()}>Header log out</button>
    );
  render(
    <Framework {...providers} title="Test App" headerStatus={headerStatus} />,
  );

  await logIn();
  await userEvent.click(screen.getByRole('button', { name: 'Header log out' }));
  expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument();
});

test('it shows the drawer Log out button by default', async () => {
  render(<Framework {...providers} title="Test App" />);
  await logIn();
  await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
  expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument();
});

test('it hides the drawer Log out button with hideLogout', async () => {
  render(<Framework {...providers} title="Test App" hideLogout />);
  await logIn();
  expect(
    screen.queryByRole('button', { name: 'Log out' }),
  ).not.toBeInTheDocument();
});

const defaultMenu = (marks: { home?: boolean; users?: boolean } = {}) =>
  new StaticMenuProvider(
    MenuStructure.fromLiteral({
      id: '',
      name: '',
      children: [
        {
          id: 'admin',
          name: 'Admin',
          requirements: ['admin'],
          children: [
            {
              id: 'users',
              name: 'Users',
              content: (item: MenuStructure) => <h1>{item.name} page</h1>,
              isDefault: marks.users,
            },
          ],
        },
        {
          id: 'home',
          name: 'Home',
          content: <h1>Home page</h1>,
          isDefault: marks.home,
        },
      ],
    }),
  );

async function logInAs(userId: string, password: string) {
  const user = userEvent.setup();
  // Rafiki keeps the user name across a log out
  await user.clear(screen.getByLabelText(/User name/));
  await user.type(screen.getByLabelText(/User name/), userId);
  await user.type(screen.getByLabelText(/Password/), password);
  await user.click(screen.getByRole('button', { name: 'Log in' }));
  return user;
}

const auth = () => new FakeAuthenticationProvider();

describe('default menu item (isDefault)', () => {
  it('shows nothing until a menu item is chosen when none is marked', async () => {
    render(
      <Framework
        authProvider={auth()}
        menuProvider={defaultMenu()}
        title="T"
      />,
    );
    await logInAs('admin', 'admin');
    await screen.findByText('Home');
    expect(screen.queryByText('Home page')).not.toBeInTheDocument();
  });

  it('opens on the marked item after login', async () => {
    render(
      <Framework
        authProvider={auth()}
        menuProvider={defaultMenu({ home: true })}
        title="T"
      />,
    );
    await logInAs('admin', 'admin');
    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(
      screen.getByTestId('menuitem.home').querySelector('.Mui-selected'),
    ).not.toBeNull();
  });

  it('opens a nested item, unfolding its parent and resolving content functions', async () => {
    render(
      <Framework
        authProvider={auth()}
        menuProvider={defaultMenu({ users: true })}
        title="T"
      />,
    );
    await logInAs('admin', 'admin');
    expect(await screen.findByText('Users page')).toBeInTheDocument();
    expect(screen.getByText('Users')).toBeVisible();
  });

  it('skips a marked item the session may not see, falling back to the next', async () => {
    render(
      <Framework
        authProvider={auth()}
        menuProvider={defaultMenu({ users: true, home: true })}
        title="T"
      />,
    );
    await logInAs('test', 'foo');
    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(screen.queryByText('Users page')).not.toBeInTheDocument();
  });

  it('returns to the default on the next login, not the last page', async () => {
    render(
      <Framework
        authProvider={auth()}
        menuProvider={defaultMenu({ home: true })}
        title="T"
      />,
    );
    const user = await logInAs('admin', 'admin');
    await user.click(await screen.findByText('Admin'));
    await user.click(screen.getByText('Users'));
    expect(await screen.findByText('Users page')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Log out' }));
    await logInAs('admin', 'admin');
    expect(await screen.findByText('Home page')).toBeInTheDocument();
    expect(screen.queryByText('Users page')).not.toBeInTheDocument();
  });
});
