import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import MomPage from '../pages/MomPage';

describe('MomPage', () => {
  it('renders the main buttons', () => {
    const { getByText } = render(<MomPage token="test-token" />);
    expect(getByText(/NEED ANUJ/i)).toBeTruthy();
    expect(getByText(/COME HERE/i)).toBeTruthy();
    expect(getByText(/CALL ME/i)).toBeTruthy();
    expect(getByText(/I'M OKAY/i)).toBeTruthy();
  });

  it('shows greeting text', () => {
    const { getByText } = render(<MomPage token="test-token" />);
    expect(getByText(/Hello, Ma/i)).toBeTruthy();
  });
});
