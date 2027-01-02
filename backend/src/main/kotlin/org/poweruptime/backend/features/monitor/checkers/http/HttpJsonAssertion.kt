package org.poweruptime.backend.features.monitor.checkers.http

import com.fasterxml.jackson.annotation.JsonIgnore
import com.jayway.jsonpath.InvalidPathException
import com.jayway.jsonpath.JsonPath
import com.jayway.jsonpath.PathNotFoundException
import com.jayway.jsonpath.ReadContext
import jakarta.validation.Constraint
import jakarta.validation.ConstraintValidator
import jakarta.validation.ConstraintValidatorContext
import jakarta.validation.Payload
import jakarta.validation.constraints.AssertTrue
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.NotNull
import jakarta.validation.constraints.Size
import kotlinx.serialization.Serializable
import org.poweruptime.backend.core.utils.Database
import java.math.BigDecimal
import kotlin.reflect.KClass

enum class HttpJsonAssertionOperator(val description: String) {
    EXISTS("to exist"),
    EQUALS("to equal"),
    NOT_EQUALS("not to equal"),
    CONTAINS("to contain"),
    GREATER_THAN("to be greater than"),
    LESS_THAN("to be less than"),
}

/**
 * What the JSON of an answer has to look like. If [path] can match more than one value, e.g. `$.services[*].status`,
 * one of them has to fit. For [HttpJsonAssertionOperator.NOT_EQUALS] all of them have to.
 */
@Serializable
data class HttpJsonAssertion(
    @get:NotBlank
    @get:Size(max = Database.MAX_JSON_PATH_LENGTH)
    @get:JsonPathSyntax
    val path: String,
    @get:NotNull
    val operator: HttpJsonAssertionOperator,
    /** Not needed for [HttpJsonAssertionOperator.EXISTS] */
    @get:Size(max = Database.MAX_JSON_ASSERTION_VALUE_LENGTH)
    val value: String? = null,
) {
    @get:JsonIgnore
    @get:AssertTrue(message = "Only numbers can be greater or less than others")
    val isComparable: Boolean get() = when (operator) {
        HttpJsonAssertionOperator.GREATER_THAN, HttpJsonAssertionOperator.LESS_THAN -> value?.toNumberOrNull() != null
        else -> true
    }

    /** Returns what is wrong, or null if the answer is as expected */
    fun findProblem(json: ReadContext): String? {
        val compiled = JsonPath.compile(path)
        val found = try {
            json.read<Any?>(compiled)
        } catch (_: PathNotFoundException) {
            return "$path was not found"
        }
        // Such a path answers with a list of all matches, which is empty if there are none
        val candidates = if (compiled.isDefinite) listOf(found) else found as List<*>
        if (candidates.isEmpty()) return "$path was not found"

        val expected = value.orEmpty()
        val isAsExpected = when (operator) {
            HttpJsonAssertionOperator.EXISTS -> true
            HttpJsonAssertionOperator.EQUALS -> candidates.any { it.isEqualTo(expected) }
            HttpJsonAssertionOperator.NOT_EQUALS -> candidates.none { it.isEqualTo(expected) }
            HttpJsonAssertionOperator.CONTAINS -> candidates.any { it.includes(expected) }
            HttpJsonAssertionOperator.GREATER_THAN -> candidates.any { (it.compareToNumber(expected) ?: 0) > 0 }
            HttpJsonAssertionOperator.LESS_THAN -> candidates.any { (it.compareToNumber(expected) ?: 0) < 0 }
        }
        if (isAsExpected) return null
        return "Expected $path ${operator.description} '$expected', but it is '${candidates.joinToString("', '")}'"
    }
}

private fun Any?.toNumber(): BigDecimal? = (this as? Number)?.toString()?.toBigDecimalOrNull()

private fun String.toNumberOrNull(): BigDecimal? = trim().toBigDecimalOrNull()

/** Null if one of them is not a number */
private fun Any?.compareToNumber(expected: String): Int? {
    // Many APIs write numbers as texts
    val actual = toNumber() ?: (this as? String)?.toNumberOrNull() ?: return null
    return expected.toNumberOrNull()?.let { actual.compareTo(it) }
}

private fun Any?.isEqualTo(expected: String): Boolean =
    toString() == expected || (this is Number && compareToNumber(expected) == 0)

private fun Any?.includes(expected: String): Boolean = when (this) {
    is List<*> -> any { it.isEqualTo(expected) }
    is Map<*, *> -> containsKey(expected)
    else -> toString().contains(expected)
}

@Target(AnnotationTarget.FIELD, AnnotationTarget.PROPERTY_GETTER, AnnotationTarget.VALUE_PARAMETER)
@Retention(AnnotationRetention.RUNTIME)
@Constraint(validatedBy = [JsonPathSyntaxValidator::class])
@MustBeDocumented
annotation class JsonPathSyntax(
    val message: String = "Must be a valid JSONPath",
    val groups: Array<KClass<*>> = [],
    val payload: Array<KClass<out Payload>> = [],
)

class JsonPathSyntaxValidator : ConstraintValidator<JsonPathSyntax, String> {
    override fun isValid(value: String?, context: ConstraintValidatorContext): Boolean {
        // Empty ones are the business of `@NotBlank`
        if (value.isNullOrBlank()) return true
        return try {
            JsonPath.compile(value)
            true
        } catch (_: InvalidPathException) {
            false
        }
    }
}
