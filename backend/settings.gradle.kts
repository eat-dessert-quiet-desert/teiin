plugins {
    // build.gradle.kts の toolchain（Java 25）が手元に無ければ、Gradle が取ってくる。
    // マシンに入っている Java の版で決めず、リポジトリで決めるため。
    id("org.gradle.toolchains.foojay-resolver-convention") version "1.0.0"
}

rootProject.name = "teiin"
