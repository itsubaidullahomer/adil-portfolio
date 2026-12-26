import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Reset scroll to the top whenever the route changes, so a new page
// doesn't inherit the previous page's scroll position. On first load, a hash
// such as /#work scrolls to that section instead.
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1));
    if (target) {
      target.scrollIntoView({ behavior: "instant" });
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
};

export default ScrollToTop;
