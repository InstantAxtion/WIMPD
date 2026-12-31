#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
classes=$(mktemp -d)
trap 'rm -rf "$classes"' EXIT
javac -d "$classes" app/src/main/java/com/instantaxtion/wimpd/Schedule.java tests/ScheduleTest.java
java -cp "$classes" com.instantaxtion.wimpd.ScheduleTest
