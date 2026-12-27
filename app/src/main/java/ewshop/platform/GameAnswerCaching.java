package ewshop.platform;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpServletResponseWrapper;
import java.io.IOException;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Decides for every answer with game data how long a browser may keep it: for a year, if the address names the current version, for
 * then the next version has another address. An error, or an answer to an old address, is never kept. Neither is a saved build: it is the
 * visitor's, and it is answered with today's technologies.
 */
@Component
class GameAnswerCaching extends OncePerRequestFilter {
    private static final String A_YEAR = "public, max-age=31536000, immutable";
    private static final String NOT_AT_ALL = "no-store";

    private final SiteVersion version;

    GameAnswerCaching(SiteVersion version) {
        this.version = version;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !isGame(request) && !request.getRequestURI().startsWith("/api/builds");
    }

    private static boolean isGame(HttpServletRequest request) {
        return request.getRequestURI().startsWith("/api/game/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        boolean mayBeKept = isGame(request) && version.value().equals(request.getParameter("v"));
        response.setHeader("X-Site-Version", version.value());
        response.setHeader(HttpHeaders.CACHE_CONTROL, mayBeKept ? A_YEAR : NOT_AT_ALL);
        chain.doFilter(request, new ErrorsAreNotKept(response));
    }

    /** A long answer is on its way before the filter is back, so the header must be right when the status is set. */
    private static class ErrorsAreNotKept extends HttpServletResponseWrapper {
        ErrorsAreNotKept(HttpServletResponse response) {
            super(response);
        }

        @Override
        public void setStatus(int status) {
            keepOnly200(status);
            super.setStatus(status);
        }

        @Override
        public void sendError(int status) throws IOException {
            keepOnly200(status);
            super.sendError(status);
        }

        @Override
        public void sendError(int status, String message) throws IOException {
            keepOnly200(status);
            super.sendError(status, message);
        }

        private void keepOnly200(int status) {
            if (status != SC_OK) {
                setHeader(HttpHeaders.CACHE_CONTROL, NOT_AT_ALL);
            }
        }
    }
}
