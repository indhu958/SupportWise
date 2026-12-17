const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");

function searchConversations() {
    const searchValue = searchInput.value.toLowerCase();

    const conversations = document.querySelectorAll(".conversation");

    conversations.forEach(function(conversation) {
        const content = conversation.textContent.toLowerCase();

        if (content.includes(searchValue)) {
            conversation.style.display = "flex";
        } else {
            conversation.style.display = "none";
        }
    });
}

if (searchButton) {
    searchButton.addEventListener("click", searchConversations);
}
if (searchInput) 
    searchInput.addEventListener("keyup", function(event) {
    if (event.key === "Enter") {
        searchConversations();
    }
});

// SupportWise AI Chat Functionality

const messageInput = document.getElementById("messageInput");
const sendButton = document.getElementById("sendButton");
const chatArea = document.getElementById("chatArea");


if (messageInput && sendButton && chatArea) {

    function sendMessage() {
        const message = messageInput.value.trim();

        if (message === "") {
            return;
        }

        // Display customer message
        const userMessage = document.createElement("div");
        userMessage.className = "user-message";
        userMessage.textContent = message;
        chatArea.appendChild(userMessage);

        messageInput.value = "";

      // Connect to Python backend
fetch("http://127.0.0.1:5000/chat", {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify({ message: message })
})
.then(response => response.json())
.then(data => {
    const aiMessage = document.createElement("div");
    aiMessage.className = "ai-message";
    aiMessage.textContent = data.reply || data.error;

    chatArea.appendChild(aiMessage);
    chatArea.scrollTop = chatArea.scrollHeight;
})
.catch(error => {
    console.error("Backend error:", error);
}); 

        chatArea.scrollTop = chatArea.scrollHeight;
    }

    sendButton.addEventListener("click", sendMessage);

    messageInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
            sendMessage();
        }
    });
}
// Dashboard statistics

const totalConversations = document.getElementById("totalConversations");
const activeCustomers = document.getElementById("activeCustomers");
const memoryStatus = document.getElementById("memoryStatus");

if (totalConversations && activeCustomers && memoryStatus) {

    fetch("http://127.0.0.1:5000/stats")
        .then(response => response.json())
        .then(data => {
            totalConversations.textContent = data.total_conversations;
            activeCustomers.textContent = data.active_customers;
            memoryStatus.textContent = data.memory_status;
        })
        .catch(error => {
            console.error("Dashboard error:", error);
        });
}
// Load real conversation history

const conversationList = document.getElementById("conversationList");

if (conversationList) {

    fetch("http://127.0.0.1:5000/history")
        .then(response => response.json())
        .then(data => {

            conversationList.innerHTML = "";

            if (data.length === 0) {
                conversationList.innerHTML =
                    "<p>No conversations found.</p>";
                return;
            }

            data.reverse().forEach(conversation => {data.reverse().forEach(conversation => {

    const card = document.createElement("div");
    card.className = "conversation";

    const details = document.createElement("div");
    details.className = "details";

    const heading = document.createElement("h3");
    heading.textContent = conversation.customer_id;

    const message = document.createElement("p");
    message.textContent = "Customer: " + conversation.message;

    const reply = document.createElement("p");
    reply.textContent = "AI Reply: " + conversation.reply;
    reply.style.display = "none";

    const date = document.createElement("small");
    date.textContent = "Date: " + conversation.timestamp;

    const viewButton = document.createElement("button");
    viewButton.textContent = "View Conversation";

    viewButton.addEventListener("click", function () {

        if (reply.style.display === "none") {
            reply.style.display = "block";
            viewButton.textContent = "Hide Conversation";
        } else {
            reply.style.display = "none";
            viewButton.textContent = "View Conversation";
        }

    });

    details.append(heading, message, reply, date);
    card.append(details, viewButton);

    conversationList.appendChild(card);

});


                const card = document.createElement("div");
                card.className = "conversation";

                const details = document.createElement("div");
                details.className = "details";

                const heading = document.createElement("h3");
                heading.textContent = conversation.customer_id;

                const message = document.createElement("p");
                message.textContent = conversation.message;

                const reply = document.createElement("p");
                reply.textContent = "AI Reply: " + conversation.reply;

                const date = document.createElement("small");
                date.textContent = "Date: " + conversation.timestamp;

                details.append(heading, message, reply, date);
                card.appendChild(details);

                conversationList.appendChild(card);
            });

        })
        .catch(error => {
            console.error("History error:", error);
            conversationList.innerHTML =
                "<p>Unable to load conversations.</p>";
        });
}