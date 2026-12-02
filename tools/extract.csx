using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using Newtonsoft.Json;
using UndertaleModLib;
using UndertaleModLib.Decompiler;
using UndertaleModLib.Models;
using UndertaleModLib.Util;

EnsureDataLoaded();

string outRoot = Environment.GetEnvironmentVariable("DELTARUNE_OUT_DIR");
if (string.IsNullOrWhiteSpace(outRoot))
{
    if (!string.IsNullOrWhiteSpace(ScriptPath))
    {
        outRoot = Path.GetFullPath(Path.Combine(Path.GetDirectoryName(ScriptPath), ".."));
    }
    else
    {
        outRoot = Directory.GetCurrentDirectory();
    }
}

string mode = (Environment.GetEnvironmentVariable("EXTRACT_MODE") ?? "all").Trim().ToLowerInvariant();
bool doGml = mode == "all" || mode == "meta" || mode == "gml";
bool doMeta = mode == "all" || mode == "meta";
bool doFonts = mode == "all" || mode == "meta" || mode == "fonts";
bool doSounds = mode == "all" || mode == "assets" || mode == "sounds";
bool doSprites = mode == "all" || mode == "assets" || mode == "sprites";
bool doLang = mode == "all" || mode == "meta" || mode == "assets" || mode == "lang";

string rawDumpDir = Path.Combine(outRoot, "raw_dump");
string gmlDir = Path.Combine(rawDumpDir, "gml");
string assetsDir = Path.Combine(outRoot, "assets");
string spritesDir = Path.Combine(assetsDir, "sprites");
string fontsDir = Path.Combine(assetsDir, "fonts");
string audioDir = Path.Combine(assetsDir, "audio");
string langDir = Path.Combine(assetsDir, "lang");

Directory.CreateDirectory(rawDumpDir);
Directory.CreateDirectory(gmlDir);
Directory.CreateDirectory(assetsDir);
Directory.CreateDirectory(spritesDir);
Directory.CreateDirectory(fontsDir);
Directory.CreateDirectory(audioDir);
Directory.CreateDirectory(langDir);

Console.WriteLine($"[extract.csx] Loaded: {Data.GeneralInfo?.DisplayName?.Content} (FilePath={FilePath})");
Console.WriteLine($"[extract.csx] outRoot={outRoot}, mode={mode}");

JsonSerializerSettings jsonSettings = new JsonSerializerSettings
{
    Formatting = Formatting.Indented,
    NullValueHandling = NullValueHandling.Include
};

void WriteJson(string path, object data)
{
    string json = JsonConvert.SerializeObject(data, jsonSettings);
    File.WriteAllText(path, json, new UTF8Encoding(false));
}

// 1. GML Code extraction
if (doGml)
{
    if (Data.IsYYC())
    {
        throw new Exception("Game uses YYC; no GML bytecode is available.");
    }

    GlobalDecompileContext globalDecompileContext = new(Data);
    Underanalyzer.Decompiler.IDecompileSettings decompilerSettings = Data.ToolInfo.DecompilerSettings;
    List<UndertaleCode> toDump = Data.Code.Where(c => c is not null && c.ParentEntry is null).ToList();
    int exportedCount = 0;
    int failedCount = 0;

    Console.WriteLine($"[extract.csx] Decompiling {toDump.Count} root GML code entries...");
    Parallel.ForEach(toDump, code =>
    {
        string safeName = code.Name.Content;
        string path = Paths.JoinVerifyWithinDirectory(gmlDir, safeName + ".gml");
        try
        {
            string text = new Underanalyzer.Decompiler.DecompileContext(globalDecompileContext, code, decompilerSettings).DecompileToString();
            File.WriteAllText(path, text, new UTF8Encoding(false));
            Interlocked.Increment(ref exportedCount);
        }
        catch (Exception ex)
        {
            File.WriteAllText(path, "/*\nDECOMPILER FAILED!\n\n" + ex.ToString() + "\n*/", new UTF8Encoding(false));
            Interlocked.Increment(ref failedCount);
        }
    });
    Console.WriteLine($"[extract.csx] GML dump complete: {exportedCount} succeeded, {failedCount} failed.");
}

// 2. Objects, Sprites, Fonts, Sounds, Rooms metadata
if (doMeta)
{
    Console.WriteLine($"[extract.csx] Exporting metadata...");

    var objectsMeta = new List<object>();
    foreach (var obj in Data.GameObjects)
    {
        if (obj is null) continue;
        var eventsList = new List<object>();
        for (int typeIdx = 0; typeIdx < obj.Events.Count; typeIdx++)
        {
            string eventTypeName = Enum.GetName(typeof(EventType), typeIdx) ?? typeIdx.ToString();
            foreach (var ev in obj.Events[typeIdx])
            {
                string subtypeName = ev.EventSubtype.ToString();
                if (typeIdx == (int)EventType.Collision)
                {
                    int objIdx = (int)ev.EventSubtype;
                    subtypeName = (objIdx >= 0 && objIdx < Data.GameObjects.Count)
                        ? (Data.GameObjects[objIdx]?.Name?.Content ?? ev.EventSubtype.ToString())
                        : ev.EventSubtype.ToString();
                }
                else if (typeIdx == (int)EventType.Step)
                {
                    subtypeName = Enum.GetName(typeof(EventSubtypeStep), ev.EventSubtype) ?? ev.EventSubtype.ToString();
                }
                else if (typeIdx == (int)EventType.Draw)
                {
                    subtypeName = Enum.GetName(typeof(EventSubtypeDraw), ev.EventSubtype) ?? ev.EventSubtype.ToString();
                }
                else if (typeIdx == (int)EventType.Other)
                {
                    subtypeName = Enum.GetName(typeof(EventSubtypeOther), ev.EventSubtype) ?? ev.EventSubtype.ToString();
                }
                else if (typeIdx == (int)EventType.Keyboard || typeIdx == (int)EventType.KeyPress || typeIdx == (int)EventType.KeyRelease)
                {
                    subtypeName = Enum.GetName(typeof(EventSubtypeKey), ev.EventSubtype) ?? ev.EventSubtype.ToString();
                }
                else if (typeIdx == (int)EventType.Mouse)
                {
                    subtypeName = Enum.GetName(typeof(EventSubtypeMouse), ev.EventSubtype) ?? ev.EventSubtype.ToString();
                }

                var codeNames = ev.Actions
                    .Where(a => a?.CodeId is not null)
                    .Select(a => a.CodeId.Name.Content)
                    .ToList();

                eventsList.Add(new
                {
                    type = eventTypeName,
                    typeId = typeIdx,
                    subtype = ev.EventSubtype,
                    subtypeName = subtypeName,
                    code = codeNames.Count == 1 ? codeNames[0] : null,
                    codes = codeNames
                });
            }
        }

        objectsMeta.Add(new
        {
            name = obj.Name?.Content,
            sprite = obj.Sprite?.Name?.Content,
            depth = obj.Depth,
            solid = obj.Solid,
            persistent = obj.Persistent,
            visible = obj.Visible,
            parent = obj.ParentId?.Name?.Content,
            mask = obj.TextureMaskId?.Name?.Content,
            events = eventsList
        });
    }
    WriteJson(Path.Combine(rawDumpDir, "objects_meta.json"), objectsMeta);
    Console.WriteLine($"[extract.csx] Wrote objects_meta.json ({objectsMeta.Count} objects)");

    var spritesMeta = new List<object>();
    foreach (var spr in Data.Sprites)
    {
        if (spr is null) continue;
        var framesList = new List<object>();
        for (int i = 0; i < spr.Textures.Count; i++)
        {
            var t = spr.Textures[i]?.Texture;
            if (t is null)
            {
                framesList.Add(new { index = i, empty = true });
            }
            else
            {
                framesList.Add(new
                {
                    index = i,
                    empty = false,
                    page = t.TexturePage?.Name?.Content,
                    sourceX = t.SourceX,
                    sourceY = t.SourceY,
                    sourceWidth = t.SourceWidth,
                    sourceHeight = t.SourceHeight,
                    targetX = t.TargetX,
                    targetY = t.TargetY,
                    targetWidth = t.TargetWidth,
                    targetHeight = t.TargetHeight,
                    boundingWidth = t.BoundingWidth,
                    boundingHeight = t.BoundingHeight
                });
            }
        }

        spritesMeta.Add(new
        {
            name = spr.Name?.Content,
            width = spr.Width,
            height = spr.Height,
            xorigin = spr.OriginX,
            yorigin = spr.OriginY,
            bbox_left = spr.MarginLeft,
            bbox_right = spr.MarginRight,
            bbox_top = spr.MarginTop,
            bbox_bottom = spr.MarginBottom,
            bboxmode = spr.BBoxMode,
            sepmasks = spr.SepMasks.ToString(),
            sepmasksId = (int)spr.SepMasks,
            playbackSpeed = spr.GMS2PlaybackSpeed,
            playbackSpeedType = spr.GMS2PlaybackSpeedType.ToString(),
            playbackSpeedTypeId = Convert.ToInt32(spr.GMS2PlaybackSpeedType),
            spriteType = spr.SSpriteType.ToString(),
            frameCount = spr.Textures.Count,
            frames = framesList
        });
    }
    WriteJson(Path.Combine(rawDumpDir, "sprites_meta.json"), spritesMeta);
    Console.WriteLine($"[extract.csx] Wrote sprites_meta.json ({spritesMeta.Count} sprites)");

    var fontsMeta = new List<object>();
    foreach (var font in Data.Fonts)
    {
        if (font is null) continue;
        var glyphsList = font.Glyphs.Select(g => new
        {
            charCode = g.Character,
            x = g.SourceX,
            y = g.SourceY,
            w = g.SourceWidth,
            h = g.SourceHeight,
            shift = g.Shift,
            offset = g.Offset,
            kerning = g.Kerning.Select(k => new
            {
                charCode = k.Character,
                shiftModifier = k.ShiftModifier
            }).ToList()
        }).ToList();

        var tex = font.Texture;
        fontsMeta.Add(new
        {
            name = font.Name?.Content,
            fontName = font.Name?.Content,
            displayName = font.DisplayName?.Content,
            emSize = font.EmSize,
            emSizeIsFloat = font.EmSizeIsFloat,
            bold = font.Bold,
            italic = font.Italic,
            charset = font.Charset,
            antiAliasing = font.AntiAliasing,
            scaleX = font.ScaleX,
            scaleY = font.ScaleY,
            lineHeight = font.LineHeight,
            ascender = font.Ascender,
            ascenderOffset = font.AscenderOffset,
            rangeStart = font.RangeStart,
            rangeEnd = font.RangeEnd,
            texture = tex is not null ? new
            {
                page = tex.TexturePage?.Name?.Content,
                sourceX = tex.SourceX,
                sourceY = tex.SourceY,
                sourceWidth = tex.SourceWidth,
                sourceHeight = tex.SourceHeight,
                targetX = tex.TargetX,
                targetY = tex.TargetY,
                targetWidth = tex.TargetWidth,
                targetHeight = tex.TargetHeight,
                boundingWidth = tex.BoundingWidth,
                boundingHeight = tex.BoundingHeight
            } : null,
            glyphs = glyphsList
        });
    }
    WriteJson(Path.Combine(rawDumpDir, "fonts_meta.json"), fontsMeta);
    Console.WriteLine($"[extract.csx] Wrote fonts_meta.json ({fontsMeta.Count} fonts)");

    var soundsMeta = new List<object>();
    foreach (var snd in Data.Sounds)
    {
        if (snd is null) continue;
        bool isCompressed = snd.Flags.HasFlag(UndertaleSound.AudioEntryFlags.IsCompressed);
        bool isEmbedded = snd.Flags.HasFlag(UndertaleSound.AudioEntryFlags.IsEmbedded);
        soundsMeta.Add(new
        {
            name = snd.Name?.Content,
            file = snd.File?.Content,
            type = snd.Type?.Content,
            audioGroup = snd.AudioGroup?.Name?.Content ?? "audiogroup_default",
            groupID = snd.GroupID,
            audioID = snd.AudioID,
            volume = snd.Volume,
            pitch = snd.Pitch,
            effects = snd.Effects,
            audioLength = snd.AudioLength,
            flags = snd.Flags.ToString(),
            isEmbedded = isEmbedded,
            isCompressed = isCompressed
        });
    }
    WriteJson(Path.Combine(rawDumpDir, "sounds_meta.json"), soundsMeta);
    Console.WriteLine($"[extract.csx] Wrote sounds_meta.json ({soundsMeta.Count} sounds)");

    var roomsMeta = new List<object>();
    foreach (var room in Data.Rooms)
    {
        if (room is null) continue;
        roomsMeta.Add(new
        {
            name = room.Name?.Content,
            caption = room.Caption?.Content,
            width = room.Width,
            height = room.Height,
            speed = room.Speed,
            persistent = room.Persistent,
            backgroundColor = room.BackgroundColor,
            drawBackgroundColor = room.DrawBackgroundColor,
            creationCode = room.CreationCodeId?.Name?.Content,
            views = room.Views?.Select((v, idx) => new
            {
                index = idx,
                enabled = v.Enabled,
                viewX = v.ViewX,
                viewY = v.ViewY,
                viewWidth = v.ViewWidth,
                viewHeight = v.ViewHeight,
                portX = v.PortX,
                portY = v.PortY,
                portWidth = v.PortWidth,
                portHeight = v.PortHeight,
                borderX = v.BorderX,
                borderY = v.BorderY,
                speedX = v.SpeedX,
                speedY = v.SpeedY,
                follow = v.ObjectId?.Name?.Content
            }).ToList(),
            gameObjects = room.GameObjects?.Select(go => new
            {
                instanceId = go.InstanceID,
                objectName = go.ObjectDefinition?.Name?.Content,
                x = go.X,
                y = go.Y,
                scaleX = go.ScaleX,
                scaleY = go.ScaleY,
                rotation = go.Rotation,
                imageIndex = go.ImageIndex,
                imageSpeed = go.ImageSpeed,
                creationCode = go.CreationCode?.Name?.Content,
                preCreateCode = go.PreCreateCode?.Name?.Content
            }).ToList()
        });
    }
    WriteJson(Path.Combine(rawDumpDir, "rooms_meta.json"), roomsMeta);
    Console.WriteLine($"[extract.csx] Wrote rooms_meta.json ({roomsMeta.Count} rooms)");
}

// 3. Export font texture PNGs
if (doFonts)
{
    Console.WriteLine($"[extract.csx] Exporting {Data.Fonts.Count} font PNGs...");
    int fontExported = 0;
    using (TextureWorker fontWorker = new TextureWorker())
    {
        foreach (var font in Data.Fonts)
        {
            if (font is null || font.Texture is null) continue;
            string outPath = Paths.JoinVerifyWithinDirectory(fontsDir, $"{font.Name.Content}.png");
            fontWorker.ExportAsPNG(font.Texture, outPath, null, false);
            fontExported++;
        }
    }
    Console.WriteLine($"[extract.csx] Exported {fontExported} font PNGs.");
}

// 4. Export sounds (embedded data.win, audiogroup1.dat, and external chapter2_windows audio files)
if (doSounds)
{
    string dataDir = Path.GetDirectoryName(FilePath);
    string targetSoundsPath = Path.Combine(rawDumpDir, "target_sounds.txt");
    HashSet<string> targetSounds = null;
    if (File.Exists(targetSoundsPath))
    {
        targetSounds = new HashSet<string>(
            File.ReadAllLines(targetSoundsPath)
                .Select(l => l.Trim())
                .Where(l => l.Length > 0 && !l.StartsWith("#")),
            StringComparer.OrdinalIgnoreCase);
    }

    Dictionary<string, IList<UndertaleEmbeddedAudio>> loadedAudioGroups = new();
    IList<UndertaleEmbeddedAudio> GetAudioGroupData(UndertaleSound sound)
    {
        string audioGroupName = sound.AudioGroup is not null ? sound.AudioGroup.Name.Content : "audiogroup_default";
        if (loadedAudioGroups.TryGetValue(audioGroupName, out var cached))
            return cached;

        string relativePath = sound.AudioGroup is UndertaleAudioGroup { Path.Content: string customPath }
            ? customPath
            : $"audiogroup{sound.GroupID}.dat";
        string groupFilePath = Paths.JoinVerifyWithinDirectory(dataDir, relativePath);
        if (!File.Exists(groupFilePath))
        {
            loadedAudioGroups[audioGroupName] = null;
            return null;
        }
        using var stream = new FileStream(groupFilePath, FileMode.Open, FileAccess.Read);
        UndertaleData groupData = UndertaleIO.Read(stream, (warning, _) => Console.WriteLine($"[AudioGroup warning] {audioGroupName}: {warning}"));
        loadedAudioGroups[audioGroupName] = groupData.EmbeddedAudio;
        return groupData.EmbeddedAudio;
    }

    bool ShouldExportSound(UndertaleSound snd)
    {
        string n = snd.Name?.Content;
        if (string.IsNullOrEmpty(n)) return false;
        if (targetSounds is not null)
        {
            return targetSounds.Contains(n);
        }
        bool isCompressed = snd.Flags.HasFlag(UndertaleSound.AudioEntryFlags.IsCompressed);
        bool isEmbedded = snd.Flags.HasFlag(UndertaleSound.AudioEntryFlags.IsEmbedded);
        if (isEmbedded || isCompressed) return true;
        string fileRef = snd.File?.Content ?? "";
        if (!fileRef.StartsWith("mus/", StringComparison.OrdinalIgnoreCase) && !fileRef.StartsWith("mus\\", StringComparison.OrdinalIgnoreCase))
            return true;
        return false;
    }

    int soundCount = 0;
    int soundErrors = 0;
    foreach (var snd in Data.Sounds)
    {
        if (snd is null || !ShouldExportSound(snd)) continue;
        string soundName = snd.Name.Content;
        bool isCompressed = snd.Flags.HasFlag(UndertaleSound.AudioEntryFlags.IsCompressed);
        bool isEmbedded = snd.Flags.HasFlag(UndertaleSound.AudioEntryFlags.IsEmbedded);
        try
        {
            if (!isCompressed && !isEmbedded)
            {
                string extFile = snd.File?.Content ?? soundName;
                List<string> candidates = new()
                {
                    Path.Combine(dataDir, extFile),
                    Path.Combine(dataDir, extFile + ".ogg"),
                    Path.Combine(dataDir, Path.GetFileName(extFile)),
                    Path.Combine(dataDir, Path.GetFileName(extFile) + ".ogg"),
                    Path.Combine(Path.GetDirectoryName(dataDir), extFile),
                    Path.Combine(Path.GetDirectoryName(dataDir), extFile + ".ogg")
                };
                string found = candidates.FirstOrDefault(File.Exists);
                if (found is not null)
                {
                    string outExt = Path.GetExtension(found);
                    if (string.IsNullOrEmpty(outExt)) outExt = ".ogg";
                    string outPath = Paths.JoinVerifyWithinDirectory(audioDir, soundName + outExt);
                    File.Copy(found, outPath, true);
                    soundCount++;
                }
                else
                {
                    Console.WriteLine($"[extract.csx] External sound file not found for {soundName}: {extFile}");
                }
            }
            else
            {
                string ext = (isEmbedded && !isCompressed) ? ".wav" : ".ogg";
                byte[] bytes = null;
                if (snd.AudioFile is not null)
                {
                    bytes = snd.AudioFile.Data;
                }
                else if (snd.GroupID > Data.GetBuiltinSoundGroupID())
                {
                    var grp = GetAudioGroupData(snd);
                    if (grp is not null && snd.AudioID >= 0 && snd.AudioID < grp.Count)
                    {
                        bytes = grp[snd.AudioID].Data;
                    }
                }
                if (bytes is not null && bytes.Length > 0)
                {
                    if (bytes.Length >= 4 && bytes[0] == (byte)'O' && bytes[1] == (byte)'g' && bytes[2] == (byte)'g' && bytes[3] == (byte)'S')
                        ext = ".ogg";
                    else if (bytes.Length >= 4 && bytes[0] == (byte)'R' && bytes[1] == (byte)'I' && bytes[2] == (byte)'F' && bytes[3] == (byte)'F')
                        ext = ".wav";

                    string outPath = Paths.JoinVerifyWithinDirectory(audioDir, soundName + ext);
                    File.WriteAllBytes(outPath, bytes);
                    soundCount++;
                }
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[extract.csx] Sound export failed for {soundName}: {ex.Message}");
            soundErrors++;
        }
    }
    Console.WriteLine($"[extract.csx] Exported {soundCount} sounds ({soundErrors} errors).");
}

// 5. Export target sprites (party members, portraits/faces, DW menu, dialogue box, icons, heart, arrows, UI, overworld props/solids)
if (doSprites)
{
    string targetSpritesPath = Path.Combine(rawDumpDir, "target_sprites.txt");
    HashSet<string> exactTargetSprites = new(StringComparer.OrdinalIgnoreCase);
    if (File.Exists(targetSpritesPath))
    {
        foreach (string line in File.ReadAllLines(targetSpritesPath))
        {
            string trimmed = line.Trim();
            if (trimmed.Length > 0 && !trimmed.StartsWith("#"))
                exactTargetSprites.Add(trimmed);
        }
    }

    // Add default sprites of key objects directly from Data.GameObjects
    string[] keyObjectPrefixes = new[]
    {
        "obj_mainchara", "obj_caterpillarchara", "obj_darkcontroller",
        "obj_dialoguer", "obj_writer", "obj_face", "obj_smallface",
        "obj_savepoint", "obj_overworldc", "obj_solid", "obj_interact",
        "obj_marker", "obj_door", "obj_dw_", "obj_castle_", "obj_cyber_",
        "obj_sur_", "obj_sul_", "obj_sdr_", "obj_sdl_"
    };
    foreach (var obj in Data.GameObjects)
    {
        if (obj?.Sprite?.Name?.Content is null) continue;
        string oname = obj.Name.Content;
        if (keyObjectPrefixes.Any(p => oname.StartsWith(p, StringComparison.OrdinalIgnoreCase)))
        {
            exactTargetSprites.Add(obj.Sprite.Name.Content);
        }
    }

    string[] exactExtras = new[]
    {
        "spr_alphysface", "spr_morearrow", "spr_savepoint", "spr_pxwhite",
        "spr_pixel_white", "spr_giantdarkdoor",
        "IMAGE_MENU", "IMAGE_MENU_ANIMATION", "IMAGE_DEPTH", "IMAGE_SOUL_BLUR",
        "spr_empty", "spr_tplogo", "spr_dog_sleep", "spr_dog_walk",
        "IMAGE_DOG", "spr_dogcar", "spr_bday_dog_TEMP", "spr_event",
        "spr_npc_originalstarwalker", "spr_treasurebox", "spr_dtrans_lightpillar",
        "spr_bullet_laser_square", "spr_sul", "spr_fieldmuslogo",
        "spr_numbersfontsmall", "spr_numbersfontbig", "spr_numbersfontbig_gold",
        "spr_lancer_dt", "spr_lancer_lt", "spr_lancer_rt", "spr_lancer_ut",
        "spr_lancer_ut_flip", "spr_lancer_wave", "spr_lancer_sleep",
        "spr_cutscene_20_lancer_stone", "spr_rurus_idle",
        "spr_acrade_retire", "spr_ja_acrade_retire",
        "spr_battlemsg", "spr_ja_battlemsg",
        "spr_ch2_cityscreen", "spr_ja_ch2_cityscreen",
        "spr_city_mice_sign_01", "spr_city_mice_sign_02", "spr_city_mice_sign_03",
        "spr_ja_city_mice_sign_01", "spr_ja_city_mice_sign_02", "spr_ja_city_mice_sign_03",
        "spr_cutscene_27_tender_goodbye", "spr_cutscene_27_tender_goodbye_ja",
        "spr_queenscreen", "spr_ja_queenscreen",
        "spr_quitmessage", "spr_ja_quitmessage",
        "spr_sneo_playback", "spr_ja_sneo_playback",
        "spr_thrashbody_b", "spr_thrashfoot_b",
        "spr_werewire_zzt_text", "spr_ja_werewire_zzt_text",
        "spr_ja_darkmenudesc", "spr_ja_dmenu_captions", "spr_ja_face_queen",
        "spr_blocktree_parts", "spr_blocktree_block", "spr_blocktree_switch",
        "spr_egg", "spr_soliddark",
        "spr_gameoverbg", "spr_gameoverbg_neo",
        "spr_cutscene_03b_susie_shock_lw", "spr_npc_sign",
        "spr_exc", "spr_emote_questionmark", "spr_emote_ellipsis",
        "spr_realisticexplosion", "spr_slidedust",
        "spr_forcefield_top", "spr_forcefield_middle",
        "spr_forcefield_right", "spr_forcefield_right_middle",
        "spr_conveyorbelt_r_blue", "spr_conveyorbelt_d_blue",
        "spr_solidcircle", "spr_solidtall"
    };
    foreach (var s in exactExtras) exactTargetSprites.Add(s);

    string[] targetPrefixes = new[]
    {
        "spr_kris", "spr_susie", "spr_ralsei", "spr_noelle", "spr_berdly_walk",
        "spr_face_", "spr_smallface", "spr_miniface",
        "spr_heart", "spr_dark", "spr_dmenu", "spr_textbox",
        "spr_head", "spr_bname", "spr_bt", "spr_hp", "spr_equipchar",
        "spr_shine", "spr_item", "spr_tension",
        "spr_solid", "spr_interact", "spr_marker", "spr_door",
        "spr_castle_", "spr_cyber_", "spr_dw_",
        "spr_sur_", "spr_sul_", "spr_sdr_", "spr_sdl_",
        "spr_ja_bname", "spr_ja_bt",
        "button_"
    };

    bool ShouldExportSprite(UndertaleSprite spr)
    {
        if (spr is not { SSpriteType: UndertaleSprite.SpriteType.Normal, Textures.Count: > 0 })
            return false;
        string n = spr.Name?.Content;
        if (string.IsNullOrEmpty(n)) return false;
        if (exactTargetSprites.Contains(n)) return true;
        foreach (string p in targetPrefixes)
        {
            if (n.StartsWith(p, StringComparison.OrdinalIgnoreCase))
                return true;
        }
        return false;
    }

    List<UndertaleSprite> spritesToDump = Data.Sprites.Where(s => s is not null && ShouldExportSprite(s)).ToList();
    Console.WriteLine($"[extract.csx] Exporting {spritesToDump.Count} sprites (padded=true)...");

    ConcurrentDictionary<string, ConcurrentBag<(UndertaleTexturePageItem PageItem, string OutPath)>> byTexPage = new();
    int totalFrames = 0;
    foreach (var spr in spritesToDump)
    {
        for (int i = 0; i < spr.Textures.Count; i++)
        {
            var t = spr.Textures[i]?.Texture;
            if (t is null || t.TexturePage is null) continue;
            string outPath = Paths.JoinVerifyWithinDirectory(spritesDir, $"{spr.Name.Content}_{i}.png");
            var bag = byTexPage.GetOrAdd(t.TexturePage.Name.Content, _ => new ConcurrentBag<(UndertaleTexturePageItem, string)>());
            bag.Add((t, outPath));
            totalFrames++;
        }
    }

    int maxDeg = Math.Max(1, Environment.ProcessorCount / 2);
    Parallel.ForEach(byTexPage, new ParallelOptions { MaxDegreeOfParallelism = maxDeg }, kvp =>
    {
        using TextureWorker worker = new();
        foreach (var item in kvp.Value)
        {
            worker.ExportAsPNG(item.PageItem, item.OutPath, null, true);
        }
    });
    Console.WriteLine($"[extract.csx] Exported {totalFrames} sprite frames across {spritesToDump.Count} sprites.");
}

// 6. Localization: copy chapter2_windows/lang/*.json AND extract lang_en.json from Ch2 GML localization calls
if (doLang)
{
    string srcLangDir = Path.Combine(Path.GetDirectoryName(FilePath), "lang");
    if (Directory.Exists(srcLangDir))
    {
        foreach (string file in Directory.GetFiles(srcLangDir, "*.json"))
        {
            string dest = Path.Combine(langDir, Path.GetFileName(file));
            File.Copy(file, dest, true);
            Console.WriteLine($"[extract.csx] Copied lang file: {Path.GetFileName(file)}");
        }
    }

    string langEnOut = Path.Combine(langDir, "lang_en.json");
    if (Directory.Exists(gmlDir))
    {
        var enMap = new SortedDictionary<string, string>(StringComparer.Ordinal);
        var callRx = new Regex(@"\b(stringsetloc|stringsetsubloc|msgsetloc|msgnextloc|msgsetsubloc|msgnextsubloc|c_msgsetloc|c_msgnextloc|c_msgsetsubloc|c_msgnextsubloc)\s*\(", RegexOptions.Compiled);

        (string val, int end)? ParseStringLiteral(string src, int startIdx)
        {
            int idx = startIdx + 1;
            var sb = new StringBuilder();
            while (idx < src.Length)
            {
                char ch = src[idx];
                if (ch == '\\' && idx + 1 < src.Length)
                {
                    char next = src[idx + 1];
                    if (next == 'n') sb.Append('\n');
                    else if (next == 'r') sb.Append('\r');
                    else if (next == 't') sb.Append('\t');
                    else sb.Append(next);
                    idx += 2;
                }
                else if (ch == '"')
                {
                    return (sb.ToString(), idx + 1);
                }
                else
                {
                    sb.Append(ch);
                    idx++;
                }
            }
            return null;
        }

        foreach (string gmlFile in Directory.GetFiles(gmlDir, "*.gml"))
        {
            string src = File.ReadAllText(gmlFile);
            foreach (Match m in callRx.Matches(src))
            {
                int idx = m.Index + m.Length;
                int depth = 1;
                var strArgs = new List<string>();
                while (idx < src.Length && depth > 0)
                {
                    char ch = src[idx];
                    if (ch == '"')
                    {
                        var parsed = ParseStringLiteral(src, idx);
                        if (parsed.HasValue)
                        {
                            if (depth == 1) strArgs.Add(parsed.Value.val);
                            idx = parsed.Value.end;
                            continue;
                        }
                    }
                    else if (ch == '(') depth++;
                    else if (ch == ')') depth--;
                    idx++;
                }
                if (strArgs.Count >= 2)
                {
                    enMap[strArgs[strArgs.Count - 1]] = strArgs[0];
                }
            }
        }
        WriteJson(langEnOut, enMap);
        Console.WriteLine($"[extract.csx] Extracted lang_en.json ({enMap.Count} localization strings)");
    }
}

Console.WriteLine("[extract.csx] Done.");
