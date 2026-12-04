package teiin.event;

import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.media.Schema.RequiredMode;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

/**
 * 募集を作る依頼。
 *
 * @param requestId 画面が送信ごとに作る値。同じ値で二度送られても募集は1つ（最初の募集を返す）
 */
public record NewEvent(
        @NotNull UUID requestId,
        @NotBlank @Size(max = NewEvent.MAX_TEXT) String title,
        @NotNull Instant startsAt,
        @NotBlank @Size(max = NewEvent.MAX_TEXT) String place,

        @Schema(requiredMode = RequiredMode.REQUIRED) @Min(1) @Max(NewEvent.MAX_CAPACITY) int capacity) {

    /** 題と場所の長さの上限（DB の CHECK と同じ）。 */
    static final int MAX_TEXT = 100;

    /** 定員の上限（DB の CHECK と同じ）。 */
    static final int MAX_CAPACITY = 999;
}
