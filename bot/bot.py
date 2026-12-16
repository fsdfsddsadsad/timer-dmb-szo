"""
Бот для ДМБ таймера. Нужен для команды /start и кнопки запуска Mini App.
Сам Mini App (index.html) работает и без этого бота.

Запуск:
    pip install -r requirements.txt
    cp .env.example .env     # и впишите токен и адрес сайта
    python bot.py
"""
import asyncio
import os

from aiogram import Bot, Dispatcher, types
from aiogram.filters import CommandStart
from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from dotenv import load_dotenv

load_dotenv()

BOT_TOKEN = os.getenv("BOT_TOKEN")
WEBAPP_URL = os.getenv("WEBAPP_URL")

if not BOT_TOKEN or not WEBAPP_URL:
    raise SystemExit("Заполните BOT_TOKEN и WEBAPP_URL в файле .env")

bot = Bot(BOT_TOKEN)
dp = Dispatcher()


@dp.message(CommandStart())
async def start(message: types.Message):
    keyboard = InlineKeyboardMarkup(
        inline_keyboard=[[
            InlineKeyboardButton(
                text="Открыть таймер 🪖",
                web_app=WebAppInfo(url=WEBAPP_URL),
            )
        ]]
    )
    await message.answer(
        "Привет! Это ДМБ таймер. Нажми кнопку ниже и узнай, сколько осталось до дембеля.",
        reply_markup=keyboard,
    )


async def main():
    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())
