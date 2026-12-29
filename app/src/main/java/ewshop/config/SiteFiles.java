package ewshop.config;

import ewshop.seo.HeadWriter;
import ewshop.seo.PageHead;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.util.DigestUtils;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.ResourceTransformerChain;
import org.springframework.web.servlet.resource.TransformedResource;

/**
 * Pages and scripts, and how long a browser may keep them. The rule belongs to the file and not to the address, so every way to a page
 * gets it, and a missing script is not remembered as missing.
 */
@Configuration
public class SiteFiles implements WebMvcConfigurer {
    private final SiteVersion version;

    public SiteFiles(SiteVersion version) {
        this.version = version;
    }

    /**
     * A browser asks every time whether a page is still the same. The date of the file cannot tell: with new game data the file is the
     * old one, but the version in it is new. So the tag is made from what is sent. It is a weak one, for a strong one stops compression.
     */
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry files) {
        files.addResourceHandler("/*.html").addResourceLocations(new ClassPathResource("static/"))
                .setCacheControl(CacheControl.noCache())
                .setUseLastModified(false)
                .setEtagGenerator(SiteFiles::weakTag)
                .resourceChain(false).addTransformer(this::withVersion);
        files.addResourceHandler("/assets/**").addResourceLocations(new ClassPathResource("static/assets/")) // their names hold a hash
                .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable());
    }

    private Resource withVersion(HttpServletRequest request, Resource page, ResourceTransformerChain chain) throws IOException {
        String html = chain.transform(request, page).getContentAsString(StandardCharsets.UTF_8);
        String marked = html.replaceFirst("<html", "<html data-version=\"" + version.value() + "\"");
        String written = request.getAttribute(PageHead.IN_REQUEST) instanceof PageHead head ? HeadWriter.write(head, marked) : marked;
        return new TransformedResource(page, written.getBytes(StandardCharsets.UTF_8));
    }

    private static String weakTag(Resource page) {
        try {
            return "W/\"" + DigestUtils.md5DigestAsHex(page.getContentAsByteArray()) + "\"";
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
