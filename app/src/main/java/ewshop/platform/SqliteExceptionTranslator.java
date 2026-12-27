package ewshop.platform;

import java.sql.SQLException;
import org.springframework.dao.CannotAcquireLockException;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.InvalidDataAccessResourceUsageException;
import org.springframework.jdbc.support.SQLExceptionTranslator;

/** The driver sends no SQL state, so Spring alone would call every error "uncategorized". */
public class SqliteExceptionTranslator implements SQLExceptionTranslator {

    @Override
    public DataAccessException translate(String task, String sql, SQLException e) {
        String message = task + ": " + e.getMessage();
        return switch (e.getErrorCode()) {
            case 19 -> new DataIntegrityViolationException(message, e);
            case 5, 6 -> new CannotAcquireLockException(message, e);
            case 1, 8 -> new InvalidDataAccessResourceUsageException(message, e);
            case 10, 11, 13, 14, 26 -> new DataAccessResourceFailureException(message, e);
            default -> null;
        };
    }
}
