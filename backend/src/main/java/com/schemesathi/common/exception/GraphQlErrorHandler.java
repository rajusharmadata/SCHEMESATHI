package com.schemesathi.common.exception;

import graphql.GraphQLError;
import graphql.schema.DataFetchingEnvironment;
import org.springframework.core.convert.ConversionException;
import org.springframework.graphql.data.method.annotation.GraphQlExceptionHandler;
import org.springframework.graphql.execution.ErrorType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.BindException;
import org.springframework.web.bind.annotation.ControllerAdvice;

/**
 * Turns Java exceptions into clean GraphQL errors.
 * Anything not listed here becomes a generic INTERNAL_ERROR, so we never leak internal details.
 */
@ControllerAdvice
public class GraphQlErrorHandler {

    @GraphQlExceptionHandler
    public GraphQLError handleNotFound(NotFoundException ex, DataFetchingEnvironment env) {
        return error(ErrorType.NOT_FOUND, ex.getMessage(), env);
    }

    @GraphQlExceptionHandler
    public GraphQLError handleBadRequest(BadRequestException ex, DataFetchingEnvironment env) {
        return error(ErrorType.BAD_REQUEST, ex.getMessage(), env);
    }

    @GraphQlExceptionHandler({BindException.class, ConversionException.class})
    public GraphQLError handleInvalidInput(Exception ex, DataFetchingEnvironment env) {
        return error(ErrorType.BAD_REQUEST, "Some of the values you sent are not valid.", env);
    }

    @GraphQlExceptionHandler
    public GraphQLError handleAccessDenied(AccessDeniedException ex, DataFetchingEnvironment env) {
        return error(ErrorType.FORBIDDEN, "You do not have permission to do this.", env);
    }

    @GraphQlExceptionHandler
    public GraphQLError handleNotLoggedIn(AuthenticationException ex, DataFetchingEnvironment env) {
        return error(ErrorType.UNAUTHORIZED, "Please log in first.", env);
    }

    @GraphQlExceptionHandler
    public GraphQLError handleAiFailure(AiServiceException ex, DataFetchingEnvironment env) {
        return error(ErrorType.INTERNAL_ERROR, ex.getMessage(), env);
    }

    private static GraphQLError error(ErrorType type, String message, DataFetchingEnvironment env) {
        return GraphQLError.newError()
                .errorType(type)
                .message(message)
                .path(env.getExecutionStepInfo().getPath())
                .location(env.getField().getSourceLocation())
                .build();
    }
}
