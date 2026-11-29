using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using Newtonsoft.Json;
using UndertaleModLib;
using UndertaleModLib.Models;
using UndertaleModLib.Util;

EnsureDataLoaded();

string projectRoot = @"c:\Users\noxcl\Documents\Projectos\Deltarune Engine\deltarune-web-port";
string outDir = Path.Combine(projectRoot, "raw_dump", "ch1", "raw_dump");
string spritesDir = Path.Combine(projectRoot, "assets", "sprites");
Directory.CreateDirectory(outDir);
Directory.CreateDirectory(spritesDir);

string displayName = Data.GeneralInfo?.DisplayName?.Content ?? "";
bool isCh1 = displayName.IndexOf("Chapter 1", StringComparison.OrdinalIgnoreCase) >= 0;
Console.WriteLine($"[extract_ch1_cliffs.csx] Loaded={displayName}, isCh1={isCh1}, IsGMS2={Data.IsGameMaker2()}");

if (isCh1)
{
    var targetRooms = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        "room_dark1", "room_dark1a", "room_dark2", "room_dark3", "room_dark3a",
        "room_dark_wobbles", "room_dark_eyepuzzle", "room_dark7"
    };

    var roomLayouts = new List<object>();
    var usedBgNames = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

    foreach (var room in Data.Rooms)
    {
        if (room is null || !targetRooms.Contains(room.Name?.Content ?? "")) continue;

        var bgs = new List<object>();
        if (room.Backgrounds is not null)
        {
            foreach (var bg in room.Backgrounds)
            {
                if (bg is null) continue;
                string bgName = bg.BackgroundDefinition?.Name?.Content;
                if (bg.Enabled && !string.IsNullOrEmpty(bgName)) usedBgNames.Add(bgName);
                if (!bg.Enabled && string.IsNullOrEmpty(bgName)) continue;
                bgs.Add(new
                {
                    enabled = bg.Enabled,
                    foreground = bg.Foreground,
                    name = bgName,
                    x = bg.X,
                    y = bg.Y,
                    speedX = bg.SpeedX,
                    speedY = bg.SpeedY,
                    stretch = bg.Stretch
                });
            }
        }

        var layers = new List<object>();
        if (room.Layers is not null)
        {
            foreach (var layer in room.Layers)
            {
                if (layer is null) continue;
                var legacyTiles = new List<object>();
                if (layer.AssetsData?.LegacyTiles is not null)
                {
                    foreach (var lt in layer.AssetsData.LegacyTiles)
                    {
                        string bgName = lt.BackgroundDefinition?.Name?.Content;
                        string sprName = lt.SpriteDefinition?.Name?.Content;
                        if (!string.IsNullOrEmpty(bgName)) usedBgNames.Add(bgName);
                        if (!string.IsNullOrEmpty(sprName)) usedBgNames.Add(sprName);
                        legacyTiles.Add(new
                        {
                            x = lt.X,
                            y = lt.Y,
                            bg = bgName,
                            sprite = sprName,
                            sourceX = lt.SourceX,
                            sourceY = lt.SourceY,
                            width = lt.Width,
                            height = lt.Height,
                            scaleX = lt.ScaleX,
                            scaleY = lt.ScaleY,
                            color = lt.Color
                        });
                    }
                }
                var layerSprites = new List<object>();
                if (layer.AssetsData?.Sprites is not null)
                {
                    foreach (var sp in layer.AssetsData.Sprites)
                    {
                        string sprName = sp.Sprite?.Name?.Content;
                        if (!string.IsNullOrEmpty(sprName)) usedBgNames.Add(sprName);
                        layerSprites.Add(new { name = sp.Name?.Content, sprite = sprName, x = sp.X, y = sp.Y, scaleX = sp.ScaleX, scaleY = sp.ScaleY });
                    }
                }
                layers.Add(new
                {
                    name = layer.LayerName?.Content,
                    type = layer.LayerType.ToString(),
                    depth = layer.LayerDepth,
                    visible = layer.IsVisible,
                    bgSprite = layer.BackgroundData?.Sprite?.Name?.Content,
                    bgColor = layer.BackgroundData?.Color,
                    tilesBg = layer.TilesData?.Background?.Name?.Content,
                    tilesX = layer.TilesData?.TilesX,
                    tilesY = layer.TilesData?.TilesY,
                    legacyTileCount = legacyTiles.Count,
                    legacyTiles = legacyTiles,
                    layerSprites = layerSprites
                });
                if (layer.BackgroundData?.Sprite?.Name?.Content is string bs) usedBgNames.Add(bs);
                if (layer.TilesData?.Background?.Name?.Content is string tb) usedBgNames.Add(tb);
            }
        }

        roomLayouts.Add(new
        {
            name = room.Name?.Content,
            width = room.Width,
            height = room.Height,
            backgroundColor = room.BackgroundColor,
            drawBackgroundColor = room.DrawBackgroundColor,
            backgrounds = bgs,
            layers = layers
        });
    }

    File.WriteAllText(
        Path.Combine(outDir, "dark_rooms_layout.json"),
        JsonConvert.SerializeObject(roomLayouts, Formatting.Indented),
        new UTF8Encoding(false)
    );
    Console.WriteLine($"[extract_ch1_cliffs.csx] Used backgrounds/tilesets: {string.Join(", ", usedBgNames.OrderBy(x => x))}");
}

string[] targetSprites = isCh1
    ? new[]
    {
        "bg_darkoutline_tiles",
        "bg_darktiles1",
        "spr_wobblything",
        "spr_wobblything_evil",
        "spr_wobblebullet",
        "spr_eyepuzzle_marking",
        "spr_magicalglass",
        "spr_dustpile",
        "spr_dustpile_parts"
    }
    : new[]
    {
        "spr_spadebullet",
        "spr_diamondbullet",
        "spr_diamondbullet_form",
        "spr_diamondbullet_vert",
        "spr_swordarea"
    };

HashSet<string> wanted = new(targetSprites, StringComparer.OrdinalIgnoreCase);
int exportedFrames = 0;
int skippedExisting = 0;

using (TextureWorker worker = new TextureWorker())
{
    foreach (var spr in Data.Sprites)
    {
        if (spr is not { SSpriteType: UndertaleSprite.SpriteType.Normal, Textures.Count: > 0 }) continue;
        string sprName = spr.Name?.Content;
        if (string.IsNullOrEmpty(sprName) || !wanted.Contains(sprName)) continue;

        for (int i = 0; i < spr.Textures.Count; i++)
        {
            var t = spr.Textures[i]?.Texture;
            if (t is null || t.TexturePage is null) continue;
            string outPath = Paths.JoinVerifyWithinDirectory(spritesDir, $"{sprName}_{i}.png");
            if (File.Exists(outPath) && new FileInfo(outPath).Length > 0)
            {
                skippedExisting++;
                continue;
            }
            worker.ExportAsPNG(t, outPath, null, true);
            exportedFrames++;
        }
    }
}

Console.WriteLine($"[extract_ch1_cliffs.csx] Exported {exportedFrames} missing sprite frames (skipped {skippedExisting} existing).");
