import React from 'react';
import { Link as RouterLink } from 'react-router-dom';

/**
 * Drop-in replacement for next/link that supports both `href` and `to`.
 * Correctly handles internal navigation, query strings, and external URLs or hash anchors.
 */
export default function Link({ href, to, children, className, ...props }) {
  const target = href || to || '#';

  if (typeof target === 'string' && (target.startsWith('http://') || target.startsWith('https://') || target.startsWith('mailto:') || target.startsWith('#'))) {
    return (
      <a href={target} className={className} {...props}>
        {children}
      </a>
    );
  }

  return (
    <RouterLink to={target} className={className} {...props}>
      {children}
    </RouterLink>
  );
}
