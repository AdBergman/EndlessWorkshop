package ewshop.platform;

import com.zaxxer.hikari.SQLExceptionOverride;
import java.sql.SQLException;
import org.sqlite.SQLiteErrorCode;

/** After a failed BEGIN the driver's connection opens no more transactions, so it must leave the pool. */
public class EvictOnBusy implements SQLExceptionOverride {

    @java.lang.Override
    public Override adjudicate(SQLException e) {
        return e.getErrorCode() == SQLiteErrorCode.SQLITE_BUSY.code ? Override.MUST_EVICT : Override.CONTINUE_EVICT;
    }
}
