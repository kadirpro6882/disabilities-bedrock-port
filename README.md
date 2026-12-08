# Disabilities (Bedrock Port)

Bu proje, **Disabilities** Java modunun **gayriresmi Minecraft Bedrock (1.26.66)** portudur. Resmi bir sürüm değildir ve yapay zekâ desteğiyle uyarlanmıştır.  
This project is an **unofficial Minecraft Bedrock (1.26.66) port** of the **Disabilities** Java mod. It is not an official release and was adapted with AI assistance.

Orijinal mod / Original mod: https://modrinth.com/mod/disabilities

## Açık Kaynak ve Lisans / Open Source & License
Açık kaynaklıdır ve orijinal modun **MIT Lisansı** koşullarına uyar (`LICENSE` dosyasına bakın).  
Open source under the original mod's **MIT License** (see `LICENSE`).

## Sürümler / Versions
Yalnızca birini kurup dünyada hem davranış hem kaynak paketini etkinleştirin / Install only one and enable both behavior & resource packs:
* **`Disabilities-Bedrock-1.26.66.mcaddon`**: Deneysel ayar istemez; sohbet engelleme gibi bazı özellikler Beta API gerektirir. / No experimental toggles needed; some features like muting chat require Beta API.
* **`Disabilities-Bedrock-1.26.66-BetaAPI.mcaddon`**: Tüm mekanikleri içerir; dünya ayarlarından **Beta API'leri** açın. / Includes all mechanics; enable **Beta APIs** in world settings.

## Komutlar / Commands
Aktif durumları ve açıklamaları **Hastalık Defteri** eşyasıyla görebilirsiniz / View active conditions and descriptions with the **Disease Book** item:
* `/dis:give @s random` (veya `all` / durum adı — or `all` / condition name)
* `/dis:remove @s all`
* `/dis:list @a`
* `/dis:next @s`
* `/dis:timer 300` (saniye / seconds, `0` kapatır / disables)
* `/dis:reset`