import { useNavigate, useLocation, useSearchParams as useRouterSearchParams } from 'react-router-dom';

/**
 * Drop-in replacement for next/navigation hooks
 */
export function useRouter() {
  const navigate = useNavigate();
  const location = useLocation();

  return {
    push: (url) => navigate(url),
    replace: (url) => navigate(url, { replace: true }),
    back: () => navigate(-1),
    forward: () => navigate(1),
    refresh: () => window.location.reload(),
    pathname: location.pathname,
  };
}

export function usePathname() {
  const location = useLocation();
  return location.pathname;
}

export function useSearchParams() {
  const [params] = useRouterSearchParams();
  return params;
}

export default {
  useRouter,
  usePathname,
  useSearchParams,
};
