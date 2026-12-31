package fr.minerite.launcher;

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayConnectionEvents;
import net.fabricmc.fabric.api.client.networking.v1.ClientPlayNetworking;
import net.fabricmc.fabric.api.networking.v1.PayloadTypeRegistry;
import net.minecraft.network.RegistryFriendlyByteBuf;
import net.minecraft.network.codec.StreamCodec;
import net.minecraft.network.protocol.common.custom.CustomPacketPayload;
import net.minecraft.resources.Identifier;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class ClientPresenceMod implements ClientModInitializer {
    private static boolean joinedMinerite;
    public record LauncherHelloPayload() implements CustomPacketPayload {
        public static final Type<LauncherHelloPayload> TYPE =
            new Type<>(Identifier.fromNamespaceAndPath("minerite", "launcher_hello"));
        public static final StreamCodec<RegistryFriendlyByteBuf, LauncherHelloPayload> STREAM_CODEC =
            StreamCodec.unit(new LauncherHelloPayload());

        @Override
        public Type<? extends CustomPacketPayload> type() {
            return TYPE;
        }
    }

    public record ShopCodePayload(String code) implements CustomPacketPayload {
        public static final Type<ShopCodePayload> TYPE =
            new Type<>(Identifier.fromNamespaceAndPath("minerite", "shop_code"));
        public static final StreamCodec<RegistryFriendlyByteBuf, ShopCodePayload> STREAM_CODEC =
            StreamCodec.of((buffer, payload) -> buffer.writeUtf(payload.code(), 64),
                buffer -> new ShopCodePayload(buffer.readUtf(64)));

        @Override
        public Type<? extends CustomPacketPayload> type() { return TYPE; }
    }

    @Override
    public void onInitializeClient() {
        PayloadTypeRegistry.serverboundPlay().register(LauncherHelloPayload.TYPE, LauncherHelloPayload.STREAM_CODEC);
        PayloadTypeRegistry.serverboundPlay().register(ShopCodePayload.TYPE, ShopCodePayload.STREAM_CODEC);
        ClientPlayConnectionEvents.JOIN.register((handler, sender, client) ->
            {
                String ip = client.getCurrentServer() == null ? "" : client.getCurrentServer().ip;
                joinedMinerite = ip.equalsIgnoreCase("play.minerite.fr") || ip.toLowerCase().startsWith("play.minerite.fr:");
                ClientPlayNetworking.send(new LauncherHelloPayload());
                sendRedeemedCodes(client.gameDirectory.toPath());
                PresenceClient.connect(client.player.getUUID(), client.player.getName().getString(), readSelectedTitle(client.gameDirectory.toPath()));
            }
        );
        ClientPlayConnectionEvents.DISCONNECT.register((handler, client) -> {
            PresenceClient.disconnect();
            if (joinedMinerite) {
                joinedMinerite = false;
                client.execute(client::stop);
            }
        });
    }

    private static void sendRedeemedCodes(Path gameDirectory) {
        Path file = gameDirectory.resolve("minerite-shop-codes.json");
        if (!Files.exists(file)) return;
        try {
            String json = Files.readString(file);
            Matcher matcher = Pattern.compile("\\\"([^\\\"]+)\\\"").matcher(json);
            while (matcher.find()) {
                String value = matcher.group(1);
                if (!"codes".equals(value)) ClientPlayNetworking.send(new ShopCodePayload(value));
            }
        } catch (Exception ignored) {
            // Le launcher réécrira le fichier à la prochaine validation de code.
        }
    }

    private static String readSelectedTitle(Path gameDirectory) {
        Path file = gameDirectory.resolve("minerite-cosmetics.json");
        if (!Files.exists(file)) return "";
        try {
            Matcher matcher = Pattern.compile("\\\"tag\\\"\\s*:\\s*\\\"([^\\\"]*)\\\"").matcher(Files.readString(file));
            return matcher.find() ? matcher.group(1) : "";
        } catch (Exception ignored) {
            return "";
        }
    }
}
