package teiin.api;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

// 確かめたいのはエラーの返し方だけなので、他の controller（DB が要る）を読み込まない。
@WebMvcTest(controllers = ApiExceptionHandlerTests.Failing.class)
@Import(ApiExceptionHandlerTests.Failing.class)
class ApiExceptionHandlerTests {

    @Autowired
    MockMvcTester mvc;

    @Test
    void 無いパスは404のProblemDetail() {
        assertThat(mvc.get().uri("/api/no-such-path"))
                .hasStatus(HttpStatus.NOT_FOUND)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
                .bodyJson()
                .extractingPath("$.status")
                .isEqualTo(404);
    }

    @Test
    void 状態コードを持つ例外はその状態コードのProblemDetail() {
        assertThat(mvc.get().uri("/api/test/conflict"))
                .hasStatus(HttpStatus.CONFLICT)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON)
                .bodyJson()
                .extractingPath("$.status")
                .isEqualTo(409);
    }

    @Test
    void 拾われなかった例外は500のProblemDetailで中身を返さない() {
        var result = mvc.get().uri("/api/test/unexpected").exchange();
        assertThat(result)
                .hasStatus(HttpStatus.INTERNAL_SERVER_ERROR)
                .hasContentType(MediaType.APPLICATION_PROBLEM_JSON);
        assertThat(result).bodyJson().extractingPath("$.status").isEqualTo(500);
        assertThat(result).bodyText().doesNotContain(Failing.SECRET);
    }

    @RestController
    static class Failing {

        static final String SECRET = "内部の事情";

        @GetMapping("/api/test/conflict")
        String conflict() {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }

        @GetMapping("/api/test/unexpected")
        String unexpected() {
            throw new IllegalStateException(SECRET);
        }
    }
}
