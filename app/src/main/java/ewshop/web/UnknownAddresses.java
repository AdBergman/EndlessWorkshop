package ewshop.web;

import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/**
 * An address where nothing stands, whether something ever did or not. A visitor gets the page of the site that says so, whoever asks for data a
 * {@link ProblemDetail}, and whatever else asks two words.
 */
@ControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
class UnknownAddresses {

    @ExceptionHandler(NoResourceFoundException.class)
    Object nothingHere(HttpServletRequest request) {
        if (request.getRequestURI().startsWith("/api/")) {
            return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, "Nothing is at this address.");
        }
        return isAVisitor(request) ? PageHead.nothingHere("Page not found", "index", request) : new ResponseEntity<>("Not found.", HttpStatus.NOT_FOUND);
    }

    /**
     * Browsers and search engines ask for a page by this name, and for a picture or a script by others. A forwarded request is one whose html
     * file is missing: without the last word it would go round for ever.
     */
    private static boolean isAVisitor(HttpServletRequest request) {
        String accepted = request.getHeader(HttpHeaders.ACCEPT);
        return List.of("GET", "HEAD").contains(request.getMethod()) && accepted != null && accepted.contains("text/html")
                && request.getDispatcherType() != DispatcherType.FORWARD;
    }
}
