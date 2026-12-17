import os
import asyncio
import json
import re
from datetime import datetime

from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from hindsight_client import Hindsight
from groq import Groq

load_dotenv()

app = Flask(__name__)
CORS(app)

STATS_FILE = "stats.json"
CONVERSATIONS_FILE = "conversations.json"

groq_client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)


def load_stats():
    if os.path.exists(STATS_FILE):
        with open(STATS_FILE, "r") as file:
            return json.load(file)

    return {
        "total_conversations": 0,
        "active_customers": []
    }


def save_stats(stats):
    with open(STATS_FILE, "w") as file:
        json.dump(stats, file)


def load_conversations():
    if os.path.exists(CONVERSATIONS_FILE):
        with open(CONVERSATIONS_FILE, "r") as file:
            return json.load(file)

    return []


def save_conversations(conversations):
    with open(CONVERSATIONS_FILE, "w") as file:
        json.dump(conversations, file, indent=4)


async def get_reply(message, customer_id):

    bank_id = f"supportwise-{customer_id.lower()}"

    client = Hindsight(
        base_url="https://api.hindsight.ai",
        api_key=os.getenv("HINDSIGHT_API_KEY")
    )

    try:
        await client.aretain(
            bank_id=bank_id,
            content=message,
            context=f"Customer support conversation for {customer_id}"
        )

        memory = await client.areflect(
            bank_id=bank_id,
            query=message
        )

        chat_response = groq_client.chat.completions.create(
            model="openai/gpt-oss-120b",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are SupportWise, a helpful customer support assistant. "
                        "Use these customer memories when relevant: "
                        f"{memory.text}. Give short, clear answers."
                    )
                },
                {
                    "role": "user",
                    "content": message
                }
            ]
        )

        return chat_response.choices[0].message.content

    finally:
        await client.aclose()


@app.route("/chat", methods=["POST"])
def chat():

    try:
        data = request.get_json()
        message = data.get("message", "").strip()

        if not message:
            return jsonify({"error": "Message is empty"}), 400

        customer_match = re.search(
            r"\bCUST\d+\b",
            message,
            re.IGNORECASE
        )

        customer_id = "Guest"

        if customer_match:
            customer_id = customer_match.group(0).upper()

        reply = asyncio.run(get_reply(message, customer_id))

        stats = load_stats()
        stats["total_conversations"] += 1

        if customer_id != "Guest":
            if customer_id not in stats["active_customers"]:
                stats["active_customers"].append(customer_id)

        save_stats(stats)

        conversations = load_conversations()

        conversations.append({
            "customer_id": customer_id,
            "message": message,
            "reply": reply,
            "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        })

        save_conversations(conversations)

        return jsonify({"reply": reply})

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/stats", methods=["GET"])
def dashboard_stats():

    stats = load_stats()

    return jsonify({
        "total_conversations": stats["total_conversations"],
        "active_customers": len(stats["active_customers"]),
        "memory_status": "Ready"
    })


@app.route("/history", methods=["GET"])
def conversation_history():

    conversations = load_conversations()

    return jsonify(conversations)


if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )

