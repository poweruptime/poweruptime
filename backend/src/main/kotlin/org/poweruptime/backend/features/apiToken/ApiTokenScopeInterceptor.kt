package org.poweruptime.backend.features.apiToken

import jakarta.servlet.http.HttpServletRequest
import jakarta.servlet.http.HttpServletResponse
import org.poweruptime.backend.core.exceptions.ForbiddenException
import org.springframework.web.method.HandlerMethod
import org.springframework.web.servlet.HandlerInterceptor

/** Rejects API tokens unless the endpoint is opened with [RequiresApiTokenScope] and the token has that scope */
class ApiTokenScopeInterceptor : HandlerInterceptor {
    override fun preHandle(request: HttpServletRequest, response: HttpServletResponse, handler: Any): Boolean {
        val apiToken = ApiTokenAuthentication.current() ?: return true

        val required = (handler as? HandlerMethod)?.getMethodAnnotation(RequiresApiTokenScope::class.java)?.value
            ?: throw ForbiddenException("Endpoint is not available for API tokens", "API_TOKEN_NOT_SUPPORTED")

        if (!apiToken.hasScope(required)) {
            throw ForbiddenException("API token needs the scope ${required.value}", "API_TOKEN_SCOPE_MISSING")
        }

        return true
    }
}
