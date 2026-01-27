import type React from 'react';

export const Canonical: React.FC = () => {
  if (typeof window === 'undefined') return null;

  return <link rel="canonical" href={`${window.location.origin}${window.location.pathname}`} />;
};
