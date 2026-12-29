package ewshop.web;

import org.springframework.http.HttpStatus;
import org.springframework.web.servlet.ModelAndView;
import org.springframework.web.servlet.view.RedirectView;

/**
 * Leads on to another address of the site, with nothing before its path. What Spring does for "redirect:" is not enough: nginx asks with
 * HTTP/1.0, and to that Tomcat answers with a whole address, which begins with http because it does not know of the visitor's https.
 */
final class ShortRedirect {
    private ShortRedirect() {}

    /** Not a permanent one: a browser would remember it, but the next version of the game can have another answer. */
    static ModelAndView to(String address) {
        var view = new RedirectView(address);
        view.setStatusCode(HttpStatus.FOUND); // with a status, the view writes the header itself
        return new ModelAndView(view);
    }
}
