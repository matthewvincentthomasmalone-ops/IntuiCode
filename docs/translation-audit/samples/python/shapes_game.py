import math
import random
from abc import ABC, abstractmethod
from enum import Enum

import pygame

WIDTH, HEIGHT = 640, 480


class Colour(Enum):
    RED = (255, 0, 0)
    BLUE = (0, 0, 255)


class Shape(ABC):
    count = 0

    def __init__(self, x, y, *, colour=Colour.RED):
        self.x = x
        self.y = y
        self.colour = colour
        self._speed = random.uniform(1.0, 3.0)
        Shape.count += 1

    @abstractmethod
    def draw(self, screen):
        ...

    @classmethod
    def at_random(cls):
        return cls(random.randint(0, WIDTH), random.randint(0, HEIGHT))

    @staticmethod
    def distance(a, b):
        return math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2)

    def move(self):
        self.y = (self.y + self._speed) % HEIGHT

    def __repr__(self):
        return f"{type(self).__name__}({self.x}, {self.y})"


class Ball(Shape):
    def __init__(self, x, y, radius=10):
        super().__init__(x, y, colour=Colour.BLUE)
        self.radius = radius

    def draw(self, screen):
        pygame.draw.circle(screen, self.colour.value, (int(self.x), int(self.y)), self.radius)


def main():
    pygame.init()
    screen = pygame.display.set_mode((WIDTH, HEIGHT))
    clock = pygame.time.Clock()
    balls = [Ball.at_random() for _ in range(10)]
    running = True
    while running:
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
            elif event.type == pygame.KEYDOWN and event.key == pygame.K_SPACE:
                balls.append(Ball.at_random())
        screen.fill((0, 0, 0))
        for ball in balls:
            ball.move()
            ball.draw(screen)
        pygame.display.flip()
        clock.tick(60)
    pygame.quit()


if __name__ == "__main__":
    main()
