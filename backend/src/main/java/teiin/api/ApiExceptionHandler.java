package teiin.api;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * API のエラーをすべて ProblemDetail（RFC 9457、{@code application/problem+json}）で返す。
 *
 * <p>Spring MVC が投げる例外（パスが無い・メソッドが違う・入力が読めない・{@code ResponseStatusException} など）は
 * 親の {@link ResponseEntityExceptionHandler} が状態コードつきの ProblemDetail にする。ここで足すのは、
 * 拾われなかった例外を 500 の ProblemDetail にすることだけ（既定のままだと Spring Boot の別の形の JSON が返る）。
 * 中身（例外の文・スタック）は返さず、ログにだけ残す。
 */
@RestControllerAdvice
public class ApiExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(Exception.class)
    @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    ProblemDetail handleUnexpected(Exception e) {
        log.error("API で拾われなかった例外", e);
        return ProblemDetail.forStatus(HttpStatus.INTERNAL_SERVER_ERROR);
    }
}
