package ewshop.encyclopedia;

import ewshop.core.PageHead;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.servlet.ModelAndView;
import org.springframework.web.servlet.resource.NoResourceFoundException;

/** An address where nothing stands and nothing ever did. A visitor gets a page of the site with a search, whatever else asks gets two words, and who asks for data a {@link ProblemDetail}. */
@ControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
class UnknownAddresses {
    private final MissingPages missing;

    UnknownAddresses(MissingPages missing) {
        this.missing = missing;
    }

    @ExceptionHandler(NoResourceFoundException.class)
    Object nothingHere(HttpServletRequest request) {
        String address = request.getRequestURI();
        if (address.startsWith("/api/")) {
            return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, "Nothing is at this address.");
        }
        if (!isAVisitor(request)) {
            return new ResponseEntity<>("Not found.", HttpStatus.NOT_FOUND);
        }
        request.setAttribute(PageHead.IN_REQUEST, missing.neverThere(Encyclopedia.nameIn(address.substring(1))));
        return new ModelAndView("forward:/encyclopedia.html", HttpStatus.NOT_FOUND);
    }

    /**
     * Browsers and search engines ask for a page by this name, and for a picture or a script by others. A forwarded request is one whose html
     * file is missing: without the last word it would go round for ever.
     */
    private static boolean isAVisitor(HttpServletRequest request) {
        String accepted = request.getHeader(HttpHeaders.ACCEPT);
        return Encyclopedia.isReading(HttpMethod.valueOf(request.getMethod())) && accepted != null && accepted.contains("text/html")
                && request.getDispatcherType() != DispatcherType.FORWARD;
    }
}
