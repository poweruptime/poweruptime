package org.poweruptime.backend.features.monitor.checkers.sql

import org.postgresql.ssl.DefaultJavaSSLFactory
import org.poweruptime.backend.features.monitor.checkers.CHECK_TIMEOUT_MS
import org.poweruptime.backend.features.monitor.checkers.CheckResultDto
import org.poweruptime.backend.features.monitor.checkers.MonitorChecker
import org.poweruptime.backend.features.monitor.checkers.MonitoringResultHandler
import org.poweruptime.backend.features.monitor.core.MonitorData
import org.poweruptime.backend.features.monitor.model.MonitorRecord
import org.poweruptime.backend.features.monitor.model.MonitorType
import java.sql.Driver
import java.sql.SQLException
import java.util.Properties

private const val TIMEOUT_SECONDS = CHECK_TIMEOUT_MS / 1000
private const val DEFAULT_QUERY = "SELECT 1"

interface SqlMonitorDataRecord {
    val host: String
    val port: Int
    val database: String?
    val username: String
    val password: String?
    val query: String?
    val tls: Boolean
    val ignoreTLS: Boolean
}

/** Signs in to a database and runs a query, whose result doesn't matter */
abstract class SqlMonitorChecker(type: MonitorType, private val driver: Driver, private val protocol: String) :
    MonitorChecker(type) {
    /** Options of the driver. They never belong into the URL, because it also contains texts from the user. */
    protected abstract fun getOptions(data: SqlMonitorDataRecord): Map<String, String>

    override fun execute(monitor: MonitorRecord, data: MonitorData): CheckResultDto {
        data as SqlMonitorDataRecord

        val host = if (':' in data.host) "[${data.host}]" else data.host
        val url = "jdbc:$protocol://$host:${data.port}/${data.database.orEmpty()}"
        val properties = Properties().apply {
            setProperty("user", data.username)
            setProperty("password", data.password.orEmpty())
            putAll(getOptions(data))
        }

        val result = MonitoringResultHandler()
        return try {
            driver.connect(url, properties).use { connection ->
                connection.isReadOnly = true
                connection.createStatement().use { statement ->
                    statement.queryTimeout = TIMEOUT_SECONDS
                    // Drivers keep the whole result in memory otherwise
                    statement.maxRows = 1
                    statement.execute(data.query ?: DEFAULT_QUERY)
                }
            }
            result.success("Query successful")
        } catch (e: SQLException) {
            // The first two digits are the class of the error, 28 stands for a wrong username or password
            val title = when (e.sqlState?.take(2)) {
                "28" -> "Sign-in failed"
                "08", null -> "Connection error"
                else -> "Query failed"
            }
            result.error(title, e.message)
        }
    }
}

class PostgresqlMonitorChecker :
    SqlMonitorChecker(MonitorType.POSTGRESQL, org.postgresql.Driver(), protocol = "postgresql") {
    override fun getOptions(data: SqlMonitorDataRecord) = mapOf(
        "ApplicationName" to "poweruptime",
        "connectTimeout" to TIMEOUT_SECONDS.toString(),
        "socketTimeout" to TIMEOUT_SECONDS.toString(),
        "loginTimeout" to TIMEOUT_SECONDS.toString(),
        // By default, read-only is ignored outside of transactions
        "readOnlyMode" to "always",
    ) + when {
        !data.tls -> mapOf("sslmode" to "disable")

        // Encrypted, but with any certificate
        data.ignoreTLS -> mapOf("sslmode" to "require")

        // The factory trusts the same certificates as Java, the default one needs a file
        else -> mapOf("sslmode" to "verify-full", "sslfactory" to DefaultJavaSSLFactory::class.java.name)
    }
}

/** The driver of MariaDB also supports MySQL */
class MysqlMonitorChecker : SqlMonitorChecker(MonitorType.MYSQL, org.mariadb.jdbc.Driver(), protocol = "mariadb") {
    override fun getOptions(data: SqlMonitorDataRecord) = mapOf(
        "connectTimeout" to CHECK_TIMEOUT_MS.toString(),
        "socketTimeout" to CHECK_TIMEOUT_MS.toString(),
        // Servers must not be able to ask for files of ours
        "allowLocalInfile" to "false",
        // Needed by the default sign-in of MySQL if the connection is not encrypted
        "allowPublicKeyRetrieval" to "true",
        "sslMode" to when {
            !data.tls -> "disable"
            data.ignoreTLS -> "trust"
            else -> "verify-full"
        },
    )
}
