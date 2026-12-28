package ewshop.platform;

import ewshop.core.PageHead;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.FileSystemResource;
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
    private final FactionHead factions;
    private final Path generatedPages;

    public SiteFiles(SiteVersion version, FactionHead factions, @Value("${seo.output-dir:generated-seo}") Path generated) {
        this.version = version;
        this.factions = factions;
        this.generatedPages = generated.toAbsolutePath().resolve("encyclopedia");
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry files) {
        pages(files, "/*.html", new ClassPathResource("static/"));
        pages(files, "/__generated-seo/encyclopedia/**", new FileSystemResource(generatedPages + "/"));
        files.addResourceHandler("/assets/**").addResourceLocations(new ClassPathResource("static/assets/")) // their names hold a hash
                .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable());
    }

    /**
     * A browser asks every time whether a page is still the same. The date of the file cannot tell: with new game data the file is the
     * old one, but the version in it is new. So the tag is made from what is sent. It is a weak one, for a strong one stops compression.
     */
    private void pages(ResourceHandlerRegistry files, String addresses, Resource folder) {
        files.addResourceHandler(addresses).addResourceLocations(folder)
                .setCacheControl(CacheControl.noCache())
                .setUseLastModified(false)
                .setEtagGenerator(SiteFiles::weakTag)
                .resourceChain(false).addTransformer(this::withVersion);
    }

    private Resource withVersion(HttpServletRequest request, Resource page, ResourceTransformerChain chain) throws IOException {
        String html = chain.transform(request, page).getContentAsString(StandardCharsets.UTF_8);
        String marked = html.replaceFirst("<html", "<html data-version=\"" + version.value() + "\"");
        String written = request.getAttribute(PageHead.IN_REQUEST) instanceof PageHead head ? HeadWriter.write(head, marked) : factions.write(request, marked);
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
