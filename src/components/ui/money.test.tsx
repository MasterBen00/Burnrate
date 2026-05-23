import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Money } from './money';

describe('Money', () => {
  it('formats USD minor units as $X.XX', () => {
    render(<Money minor={123450} currency="USD" />);
    expect(screen.getByText('$1,234.50')).toBeInTheDocument();
  });

  it('renders a negative amount with leading minus', () => {
    render(<Money minor={-450} currency="USD" />);
    expect(screen.getByText('-$4.50')).toBeInTheDocument();
  });

  it('uses positive intent color class when intent="positive"', () => {
    const { container } = render(<Money minor={100} currency="USD" intent="positive" />);
    expect(container.firstChild).toHaveClass('text-positive');
  });

  it('uses negative intent color class when intent="negative"', () => {
    const { container } = render(<Money minor={100} currency="USD" intent="negative" />);
    expect(container.firstChild).toHaveClass('text-negative');
  });

  it('applies the numeric class for mono+tabular rendering', () => {
    const { container } = render(<Money minor={100} currency="USD" />);
    expect(container.firstChild).toHaveClass('numeric');
  });
});
