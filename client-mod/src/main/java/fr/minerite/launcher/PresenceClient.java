package fr.minerite.launcher;

import net.minecraft.client.Minecraft;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.WebSocket;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Présence partagée entre les clients Minerite, sans modification du serveur Minecraft. */
public final class PresenceClient {
    private static final String PRESENCE_URL = "wss://minerite-launcher.onrender.com/presence";
    private static final Pattern PLAYER = Pattern.compile(
        "\\{\\\"uuid\\\":\\\"([^\\\"]+)\\\",\\\"name\\\":\\\"([^\\\"]*)\\\",\\\"title\\\":\\\"([^\\\"]*)\\\",\\\"badge\\\":\\\"([^\\\"]*)\\\"\\}"
    );
    private static final Map<UUID, PlayerPresence> PLAYERS = new ConcurrentHashMap<>();
    private static volatile WebSocket socket;

    private PresenceClient() { }

    public static boolean usesMinerite(UUID uuid) {
        return PLAYERS.containsKey(uuid);
    }

    public static String title(UUID uuid) {
        PlayerPresence presence = PLAYERS.get(uuid);
        return presence == null ? "" : presence.title();
    }

    public static void connect(UUID uuid, String name, String title) {
        disconnect();
        String message = "{\"type\":\"hello\",\"uuid\":\"" + uuid + "\",\"name\":\"" + clean(name) +
            "\",\"title\":\"" + clean(title) + "\"}";
        HttpClient.newHttpClient().newWebSocketBuilder()
            .buildAsync(URI.create(PRESENCE_URL), new Listener())
            .thenAccept(webSocket -> {
                socket = webSocket;
                webSocket.sendText(message, true);
            })
            .exceptionally(error -> null);
    }

    public static void disconnect() {
        WebSocket current = socket;
        socket = null;
        PLAYERS.clear();
        if (current != null) current.sendClose(WebSocket.NORMAL_CLOSURE, "bye");
    }

    private static String clean(String value) {
        return value == null ? "" : value.replace("\\", "").replace("\"", "").trim();
    }

    private static void updateRoster(String json) {
        Map<UUID, PlayerPresence> next = new ConcurrentHashMap<>();
        Matcher matcher = PLAYER.matcher(json);
        while (matcher.find()) {
            try {
                UUID uuid = UUID.fromString(matcher.group(1));
                next.put(uuid, new PlayerPresence(matcher.group(2), matcher.group(3)));
            } catch (IllegalArgumentException ignored) { }
        }
        Minecraft.getInstance().execute(() -> {
            PLAYERS.clear();
            PLAYERS.putAll(next);
        });
    }

    private record PlayerPresence(String name, String title) { }

    private static final class Listener implements WebSocket.Listener {
        @Override
        public void onOpen(WebSocket webSocket) {
            webSocket.request(1);
        }

        @Override
        public CompletableFuture<?> onText(WebSocket webSocket, CharSequence data, boolean last) {
            if (last) updateRoster(data.toString());
            webSocket.request(1);
            return CompletableFuture.completedFuture(null);
        }
    }
}
