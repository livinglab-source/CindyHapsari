import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import LandingPage from '../../src/components/LandingPage';

describe('LandingPage Component', () => {
  it('renders title and triggers login callback on click', () => {
    const onOpenLogin = vi.fn();
    render(<LandingPage language="id" onOpenLogin={onOpenLogin} />);
    
    // Check key hero titles
    expect(screen.getByText(/Riset Akuakultur Berbasis/i)).toBeInTheDocument();
    
    // Check portal button is present
    const portalBtn = screen.getByText(/Portal Monitoring/i);
    expect(portalBtn).toBeInTheDocument();
    
    // Click button and verify trigger
    fireEvent.click(portalBtn);
    expect(onOpenLogin).toHaveBeenCalledTimes(1);
  });
});
