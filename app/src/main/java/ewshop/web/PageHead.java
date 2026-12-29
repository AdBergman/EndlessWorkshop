package ewshop.web;

import ewshop.application.heading.Heading;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.web.servlet.ModelAndView;

/**
 * What stands in the head of a page before any script runs. Whoever gets a link to it sees this, and a search does. The browser writes the
 * same later: {@code PageSeo.tsx}.
 *
 * @param title       of the tab
 * @param description empty where nothing stands
 * @param address     the one that the page is known by, without the name of the site. Empty where nothing stands
 * @param listed      a search may show it
 */
public record PageHead(String title, Optional<String> description, Optional<String> address, boolean listed) {
    public static final String SITE = "https://endlessworkshop.dev";

    /** The name of the request attribute. A request that has one gets it written into the html file that is sent. */
    public static final String IN_REQUEST = PageHead.class.getName();

    static PageHead of(Heading heading, String address) {
        return new PageHead(heading.title(), Optional.of(heading.description()), Optional.of(address), true);
    }

    /** @param file the html file, without its ending */
    ModelAndView in(String file, HttpServletRequest request) {
        return send(file, HttpStatus.OK, request);
    }

    /** For an address where nothing stands. The page in the file says it in the browser too: {@code NotHere.tsx}. */
    static ModelAndView nothingHere(String title, String file, HttpServletRequest request) {
        return new PageHead(Heading.titled(title), Optional.empty(), Optional.empty(), false).send(file, HttpStatus.NOT_FOUND, request);
    }

    private ModelAndView send(String file, HttpStatus status, HttpServletRequest request) {
        request.setAttribute(IN_REQUEST, this);
        return new ModelAndView("forward:/" + file + ".html", status);
    }
}
