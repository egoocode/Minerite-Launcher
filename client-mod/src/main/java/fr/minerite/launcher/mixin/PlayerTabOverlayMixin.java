package fr.minerite.launcher.mixin;

import fr.minerite.launcher.PresenceClient;
import net.minecraft.ChatFormatting;
import net.minecraft.client.gui.components.PlayerTabOverlay;
import net.minecraft.client.multiplayer.PlayerInfo;
import net.minecraft.network.chat.Component;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

@Mixin(PlayerTabOverlay.class)
abstract class PlayerTabOverlayMixin {
    @Inject(method = "getNameForDisplay", at = @At("RETURN"), cancellable = true)
    private void minerite$addTabBadge(PlayerInfo playerInfo, CallbackInfoReturnable<Component> cir) {
        var uuid = playerInfo.getProfile().id();
        if (!PresenceClient.usesMinerite(uuid)) return;
        String title = PresenceClient.title(uuid);
        var badge = Component.literal("◆ ").withStyle(ChatFormatting.AQUA);
        if (!title.isBlank()) badge.append(Component.literal("[" + title + "] ").withStyle(ChatFormatting.GOLD));
        badge.append(cir.getReturnValue());
        cir.setReturnValue(badge);
    }
}
