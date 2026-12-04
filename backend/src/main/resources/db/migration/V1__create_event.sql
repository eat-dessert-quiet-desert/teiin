-- 募集。id は参加表のリンク（募集リンク）に載る推測されにくい値で、API が作って渡す。
-- request_id は画面が作る送信ごとの値。二重に送られても募集を1つにする（同じ値なら最初の募集を返す）。
CREATE TABLE event (
    id         text        PRIMARY KEY,
    request_id uuid        NOT NULL UNIQUE,
    title      text        NOT NULL CHECK (char_length(title) BETWEEN 1 AND 100),
    starts_at  timestamptz NOT NULL,
    place      text        NOT NULL CHECK (char_length(place) BETWEEN 1 AND 100),
    capacity   integer     NOT NULL CHECK (capacity BETWEEN 1 AND 999),
    created_at timestamptz NOT NULL DEFAULT now()
);
