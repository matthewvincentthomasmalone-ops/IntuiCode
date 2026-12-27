#include <Servo.h>

const int TRIG = 9, ECHO = 10;
const int leftMotor[] = {3, 4};
const int rightMotor[] = {5, 6};
Servo neck;

enum State { FORWARD, TURNING, STOPPED };
State state = STOPPED;

long distanceCm() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long duration = pulseIn(ECHO, HIGH, 30000);
  return duration * 0.034 / 2;
}

void drive(int left, int right) {
  analogWrite(leftMotor[0], left > 0 ? left : 0);
  analogWrite(leftMotor[1], left < 0 ? -left : 0);
  analogWrite(rightMotor[0], max(right, 0));
  analogWrite(rightMotor[1], abs(min(right, 0)));
}

void setup() {
  Serial.begin(115200);
  while (!Serial) {
    ;
  }
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  for (int i = 0; i < 2; i++) {
    pinMode(leftMotor[i], OUTPUT);
    pinMode(rightMotor[i], OUTPUT);
  }
  neck.attach(11);
  neck.write(90);
  randomSeed(analogRead(A5));
}

void loop() {
  if (Serial.available() > 0) {
    char command = Serial.read();
    switch (command) {
      case 'f': state = FORWARD; break;
      case 's': state = STOPPED; break;
      default: Serial.println("?");
    }
  }

  if (state == FORWARD) {
    if (distanceCm() < 20) {
      state = TURNING;
    } else {
      drive(200, 200);
    }
  } else if (state == TURNING) {
    int side = random(0, 2) ? 1 : -1;
    drive(180 * side, -180 * side);
    delay(400);
    state = FORWARD;
  } else {
    drive(0, 0);
  }

  for (int angle = 0; angle <= 180; angle += 10) {
    neck.write(angle);
    delay(15);
  }
}
