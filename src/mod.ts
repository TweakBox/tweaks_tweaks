import { DependencyContainer } from "tsyringe"
import { IPostDBLoadMod } from "@spt/models/external/IPostDBLoadMod"
import { DatabaseServer } from "@spt/servers/DatabaseServer"
import { IDatabaseTables } from "@spt/models/spt/server/IDatabaseTables"
import { ITemplateItem, IProps } from "@spt/models/eft/common/tables/ITemplateItem"
import { IPreSptLoadMod } from "@spt/models/external/IPreSptLoadMod"
import { ILogger } from "@spt/models/spt/utils/ILogger"
import { LogTextColor } from "@spt/models/spt/logging/LogTextColor"

import configJson = require("../config.json")

class Mod implements IPostDBLoadMod, IPreSptLoadMod {
    private modName!: string
    private logger!: ILogger
    private table!: IDatabaseTables
    private items!: Record<string, ITemplateItem>
    private locales!: Record<string, Record<string, string>>
    private addedItems = 0
    preSptLoad(container: DependencyContainer): void {
        // get the logger from the server container
        this.modName = "[TweakBox]"
        this.logger = container.resolve<ILogger>("WinstonLogger")
        this.logger.logWithColor(`${this.modName} Tweak's Tweaks`, LogTextColor.GREEN)
    }

    public fetchItemName(itemId: string, locale = "en"): string {
        if (typeof this.locales[locale][`${itemId} Name`] !== "undefined")
            return this.locales[locale][`${itemId} Name`]
        else if (typeof this.locales["en"][`${itemId} Name`] !== "undefined")
            return this.locales["en"][`${itemId} Name`]
        else if (typeof this.items[itemId]?._props?.Name !== "undefined")
            return this.items[itemId]._props.Name
        else
            return ""
    }

    public fetchItemShortName(itemId: string, locale = "en"): string {
        if (typeof this.locales[locale][`${itemId} ShortName`] !== "undefined")
            return this.locales[locale][`${itemId} ShortName`]
        else if (typeof this.locales["en"][`${itemId} ShortName`] !== "undefined")
            return this.locales["en"][`${itemId} ShortName`]
        else if (typeof this.items[itemId]?._props?.ShortName !== "undefined")
            return this.items[itemId]._props.ShortName
        else
            return ""
    }

    public addItemToSpecialSlotsFilter(itemToAdd: string): void {
        const specialPockets = this.table.templates.items["627a4e6b255f7527fb05a0f6"];
        for (let i = 0; i < specialPockets._props.Slots.length; i++) {
            const slot = specialPockets._props.Slots[i];
            if (slot._props.filters && slot._props.filters[0]) {
                const filterArray = slot._props.filters[0].Filter;
                if (!filterArray.includes(itemToAdd)) {
                    filterArray.push(itemToAdd);
                }
            }
        }
    }

    public addItemToFilter(itemToAdd: string, itemToInsertInto: string, slot: Number = 0): void {
        if (!this.items[itemToInsertInto]._props.Slots[slot]._props.filters[0].Filter.includes(itemToAdd)) {
            this.items[itemToInsertInto]._props.Slots[slot]._props.filters[0].Filter.push(itemToAdd)
            this.addedItems++
            if (configJson.verboseLogging)
                this.logger.info(`${this.modName} Added ${this.fetchItemName(itemToAdd)} to ${this.fetchItemName(itemToInsertInto)}`)
        }
    }

    public addItemsToFilter(itemsToAdd: string[], itemToInsertInto: string, slot: Number = 0): void {
        for (const itemToAdd of itemsToAdd)
            if (!this.items[itemToInsertInto]._props.Slots[slot]._props.filters[0].Filter.includes(itemToAdd))
                this.addItemToFilter(itemToAdd, itemToInsertInto, slot)
    }

    public addItemWithItem(itemToAdd: string, itemToInsertWith: string): void {
        for (const itemId in this.items)
            for (const slot in this.items[itemId]._props.Slots)
                if (this.items[itemId]._props.Slots[slot]._props.filters[0].Filter.includes(itemToInsertWith))
                    this.addItemToFilter(itemToAdd, itemId, Number(slot))
    }

    public duplicateFilterToItem(itemToDuplicateFilter: string, itemToAdd: string, slot: Number = 0, slotToAddTo: Number = 0): void {
        this.addItemsToFilter(this.items[itemToDuplicateFilter]._props.Slots[slot]._props.filters[0].Filter, itemToAdd, slotToAddTo)
    }

    public duplicateItemParentFilterToItem(itemToFindInFilter: string, itemFilterSource: string, slot: Number = 0): void {
        for (const itemId in this.items)
            for (const slotF in this.items[itemId]._props.Slots)
                if (this.items[itemId]._props.Slots[Number(slotF)]._props.filters[0].Filter.includes(itemToFindInFilter))
                    this.addItemsToFilter(this.items[itemFilterSource]._props.Slots[slot]._props.filters[0].Filter, itemId, Number(slotF))
    }

    public removeItemInItem(itemToRemove: string, parentItem: string, slot: Number): void {
        if (this.items[parentItem]._props.Slots[slot]._props.filters[0].Filter.includes(itemToRemove)) {
            const index = this.items[parentItem]._props.Slots[slot]._props.filters[0].Filter.indexOf(itemToRemove)
            // this.items[parentItem]._props.Slots[slot]._props.filters[0].Filter = this.items[parentItem]._props.Slots[slot]._props.filters[0].Filter.filter(id => id !== itemToRemove)
            this.items[parentItem]._props.Slots[slot]._props.filters[0].Filter.splice(index, 1)
        }
    }

    public removeItemFromAllItems(itemToRemove: string): void {
        for (const itemId in this.items)
            for (const slot in this.items[itemId]._props.Slots)
                if (this.items[itemId]._props.Slots[slot]._props.filters[0].Filter.includes(itemToRemove))
                    this.removeItemInItem(itemToRemove, itemId, Number(slot))

        // delete this.items[itemToRemove]
    }

    public postDBLoad(container: DependencyContainer): void {
        // get database from server
        const databaseServer = container.resolve<DatabaseServer>("DatabaseServer")

        // Get all the in-memory json found in /assets/database
        this.table = databaseServer.getTables()
        this.items = this.table.templates.items
        this.locales = this.table.locales.global

        let compactSights = [
            "5b31163c5acfc400153b71cb", // SIG Sauer ROMEO sight mount
            "5a33b652c4a28232996e407c", // Trijicon RMR high profile mount
            "61714b2467085e45ef140b2c", // Recknagel Era-Tac Sunshade mount for Aimpoint T-1 sights
            "4330375080cfa3b0acf681c0", // Geissele Super Precision T1 Lower 1/3 Co-Witness mount (Black) | **EpicRangeTime-Weapons
            "dc443bf6ab32570c69096e37", // Geissele Super Precision T1 Lower 1/3 Co-Witness mount (FDE) | **EpicRangeTime-Weapons
        ]

        let verticalForegrips = [
            "5cda9bcfd7f00c0c0b53e900", // ASh-12 vertical foregrip
            "5c7fc87d2e221644f31c0298", // BCM GUNFIGHTER MOD 3 vertical foregrip
            "672e2e757efbbef26ff61046", // BCM GUNFIGHTER MOD 3 vertical foregrip (Blue tape) | **MoxoPixel-TacticalGearComponent
            "672e2e7546454a975e0b7a3b", // BCM GUNFIGHTER MOD 3 vertical foregrip (FDE tape) | **MoxoPixel-TacticalGearComponent
            "672e2e75ea372126f4fcb874", // BCM GUNFIGHTER MOD 3 vertical foregrip (reversed) | **MoxoPixel-TacticalGearComponent
            "59f8a37386f7747af3328f06", // Fortis Shift tactical foregrip
            "619386379fb0c665d5490dbe", // HK Sturmgriff foregrip
            "5c87ca002e221600114cb150", // KAC vertical foregrip
            "59fc48e086f77463b1118392", // Magpul RVG foregrip (Black)
            "5fce0cf655375d18a253eff0", // Magpul RVG foregrip (FDE)
            "64806bdd26c80811d408d37a", // RTM Osovets P-2 tactical foregrip
            "64807a29e5ffe165600abc97", // RTM Osovets P-2 tactical foregrip (Khaki)
            "5cf4fb76d7f00c065703d3ac", // RTM Pillau tactical foregrip
            "648067db042be0705c0b3009", // RTM Pillau tactical foregrip (Sand)
            "65169d5b30425317755f8e25", // RTM Pillau P-2 tactical foregrip (Red)
            "672e2e756bdff59d722213c9", // SAKO Vertical Foregrip | **MoxoPixel-TacticalGearComponent
            "672e2e755898793d805ec2c3", // SAKO Vertical Foregrip OD | **MoxoPixel-TacticalGearComponent
            "5f6340d3ca442212f4047eb2", // Tactical Dynamics Skeletonized Foregrip
            "661e52415be02310ed07a07a", // TangoDown Stubby BGV-QDK foregrip (Black)
            "661e52b5b099f32c28003586", // TangoDown Stubby BGV-QDK foregrip (FDE)
            "558032614bdc2de7118b4585", // TangoDown Stubby BGV-MK46K foregrip (Black)
            "58c157c886f774032749fb06", // TangoDown Stubby BGV-MK46K foregrip (Stealth Grey)
            "58c157be86f77403c74b2bb6", // TangoDown Stubby BGV-MK46K foregrip (FDE)
            "661e52e29c8b4dadef008577", // TangoDown BGV-QDITI foregrip (Black)
            "661e53149c8b4dadef008579", // TangoDown BGV-QDITI foregrip (FDE)
            "591af28e86f77414a27a9e1d", // Viking Tactics UVG tactical foregrip
            "5c1bc4812e22164bef5cfde7", // Zenit RK-0 tactical foregrip
            "5c1bc5612e221602b5429350", // Zenit RK-1 tactical foregrip
            "5c1cd46f2e22164bef5cfedb", // Zenit RK-1 tactical foregrip on B-25U mount
            "5c1bc5af2e221602b412949b", // Zenit RK-2 tactical foregrip
            "5c1bc5fb2e221602b1779b32", // Zenit RK-4 tactical foregrip
            "5c1bc7432e221602b412949d", // Zenit RK-5 tactical foregrip
            "5c1bc7752e221602b1779b34", // Zenit RK-6 tactical foregrip
        ]

        let rmrMount = [
            "81ee14e532991b2b9993ae0e",// Reptilia 2.5mm RMR Riser for Trijicon RMR + Trijicon RMR reflex sight | **EpicRangeTime-Weapons
            "ac738256c846acc25b183a80",// Reptilia 2.5mm RMR Riser for Trijicon RMR (DDC) + Trijicon RMR reflex sight | **EpicRangeTime-Weapons
            "26f02172906cbaa1ae78e57d",// Reptilia 10mm RMR Riser for Trijicon RMR + Trijicon RMR reflex sight | **EpicRangeTime-Weapons
            "87690b1fadc788a959d42e46",// Reptilia 10mm RMR Riser for Trijicon RMR (DDC) + Trijicon RMR reflex sight | **EpicRangeTime-Weapons
            "5a1539825682a7fa06dc4243",// Holosun HS507C (Green reticle) + Trijicon RMR reflex sight | **Epic-SamSWAT Optics Port
            "2f5f355a48a470aeb12452b1",// Holosun HS507C (Red reticle) + Trijicon RMR reflex sight | **Epic-SamSWAT Optics Port
            "684ca7ab1a059f229b96e1a3",// Trijicon SRO reflex sight + Trijicon RMR reflex sight | **Echoes-of-Tarkov---Requisitions
            "684ca7a7dd567362e6a2d719"// Trijicon SRO reflex sight (FDE) + Trijicon RMR reflex sight | **Echoes-of-Tarkov---Requisitions
        ]

        this.addItemsToFilter(compactSights, "5649a2464bdc2d91118b45a8") //NcSTAR MPR45 Backup mount

        for (const mntId of rmrMount) {
            this.addItemWithItem(mntId, "5a32aa8bc4a2826c6e06d737")
            this.logger.info(`${this.modName} added RMR mount: ${this.fetchItemShortName(mntId)}`)
        }

        this.addItemWithItem("5649a2464bdc2d91118b45a8", "5bc09a18d4351e003562b68e") // NcSTAR MPR45 Backup mount + Magpul MBUS Gen2 flip-up rear sight
        this.addItemWithItem("5649a2464bdc2d91118b45a8", "5bc09a30d4351e00367fb7c8") // NcSTAR MPR45 Backup mount + Magpul MBUS Gen2 flip-up front sight
        this.addItemWithItem("5649a2464bdc2d91118b45a8", "5649d9a14bdc2d79388b4580") // NcSTAR MPR45 Backup mount + AK Taktika Tula TT01 rear sight rail
        this.addItemWithItem("68bb6be346d4437fb40002e0", "5649a2464bdc2d91118b45a8") // Arisaka offset optic mount + NcSTAR MPR45 Backup mount
        this.addItemWithItem("85a2077a2a40a73a0f95f74a", "5649a2464bdc2d91118b45a8") // Larue LT724 Angled CQB Micro T-1 mount + NcSTAR MPR45 Backup mount
        this.addItemWithItem("f07a16a89f1c954f72bbf50e", "5649a2464bdc2d91118b45a8") // Reptilia Offset mount for Aimpoint ACRO (Black) + NcSTAR MPR45 Backup mount
        this.addItemWithItem("f07a16a89f1c954f72bbf50e", "5649a2464bdc2d91118b45a8") // Reptilia Offset mount for Aimpoint ACRO (FDE) + NcSTAR MPR45 Backup mount

        this.addItemWithItem("923987338260a1bb89e6a11b", "5b7be47f5acfc400170e2dd2") // Magpul M-LOK 2.5 inch rail (for bipods only) + Magpul M-LOK 2.5 inch rail | **EpicRangeTime-Weapons
        this.addItemWithItem("8af8534244b4e4189d53bec2", "923987338260a1bb89e6a11b") // Magpul M-Lok bipod + Magpul M-LOK 2.5 inch rail (for bipods only) | **EpicRangeTime-Weapons
        this.addItemWithItem("6269545d0e57f218e4548ca2", "5b7be47f5acfc400170e2dd2") // Magpul M-LOK Offset Light Mount + Magpul M-LOK 2.5 inch rail

        this.addItemWithItem("672e2e75e352ae625453519b", "56def37dd2720bec348b456a") // FTX tactical device + SureFire X400 Ultra tactical flashlight with laser | **MoxoPixel-TacticalGearComponent
        this.addItemWithItem("672e2e7511180730151307bc", "544909bb4bdc2d6f028b4577") // KAC Rail Cover + L3Harris AN/PEQ-15 tactical device | **MoxoPixel-TacticalGearComponent
        this.addItemWithItem("672e2e75ecdecad1471639ad", "544909bb4bdc2d6f028b4577") // LWRCI Railskin + L3Harris AN/PEQ-15 tactical device | **MoxoPixel-TacticalGearComponent
        this.addItemWithItem("672e2e75645f9ad09f4b949d", "544909bb4bdc2d6f028b4577") // LWRCI Railskin OD + L3Harris AN/PEQ-15 tactical device | **MoxoPixel-TacticalGearComponent
        this.addItemWithItem("672e2e75ebb3b5f3e2cb6291", "544909bb4bdc2d6f028b4577") // LWRCI Railskin FDE + L3Harris AN/PEQ-15 tactical device | **MoxoPixel-TacticalGearComponent

        this.duplicateFilterToItem("5b7be47f5acfc400170e2dd2", "6269220d70b6c02e665f2635") // Magpul M-LOK 2.5 inch rail => Magpul M-LOK Cantilever Mount
        this.duplicateFilterToItem("5b7be47f5acfc400170e2dd2", "6269545d0e57f218e4548ca2") // Magpul M-LOK 2.5 inch rail => Magpul M-LOK Offset Light Mount
        this.duplicateFilterToItem("5b7be47f5acfc400170e2dd2", "669a6a4a525be1d2d004b8eb") // Magpul M-LOK 2.5 inch rail => Magpul M-LOK 0.93 inch rail
        this.duplicateFilterToItem("669a6a4a525be1d2d004b8eb", "5b7be47f5acfc400170e2dd2") // Magpul M-LOK 0.93 inch rail => Magpul M-LOK 2.5 inch rail

        this.duplicateFilterToItem("923987338260a1bb89e6a11b", "67111094d1758189fc0bd223") // Magpul M-LOK 2.5 inch rail (for bipods only) => Corvus Defensio KeyMod 1.8 inch rail section | **EpicRangeTime-Weapons
        this.duplicateFilterToItem("923987338260a1bb89e6a11b", "59e0bdb186f774156f04ce82") // Magpul M-LOK 2.5 inch rail (for bipods only) => Vltor CASV KeyMod 2 inch rail | **EpicRangeTime-Weapons
        this.duplicateFilterToItem("923987338260a1bb89e6a11b", "623c2f652febb22c2777d8d7") // Magpul M-LOK 2.5 inch rail (for bipods only) => CNC Guns KeyMod 2 inch rail | **EpicRangeTime-Weapons

        this.duplicateFilterToItem("5b7be47f5acfc400170e2dd2", "68e57974a8470fb16109aff8") // Magpul M-LOK 2.5 inch rail => Troy Quick Attach Rail Section (2-Slot) | **Eco-Attachment Emporium
        this.duplicateFilterToItem("5b7be47f5acfc400170e2dd2", "6529119424cbe3c74a05e5bb", 0, 4) // Magpul M-LOK 2.5 inch rail => MCX-SPEAR 6.8x51 upper reciever (canted mount slot)
        this.duplicateFilterToItem("6184055050224f204c1da540", "682a97a707ec1d7ca369afc4", 1, 1) // Longbow 7.62x39 bolt-action rifle => FN SCAR-L MK2 .300 Blackout assault rifle | **Massivesoft-Guns
        this.duplicateFilterToItem("5b2389515acfc4771e1be0c0", "5b2389515acfc4771e1be0c0", 1, 2) // Burris AR-P.E.P.R. 30mm ring scope mount
        this.duplicateFilterToItem("6171407e50224f204c1da3c5", "6171407e50224f204c1da3c5", 1, 2) // Recknagel Era-Tac 30mm ring scope mount
        this.duplicateFilterToItem("61713cc4d8e3106d9806c109", "61713cc4d8e3106d9806c109", 1, 2) // Recknagel Era-Tac 34mm ring scope mount
        this.duplicateFilterToItem("5bbdb811d4351e45020113c7", "5bc5a372d4351e44f824d17f") // Mosin Rifle AIM Sports Tri-Rail mount => Mosin Rifle AIM Sports MNG rail mount

        this.duplicateFilterToItem("5aa66a9be5b5b0214e506e89", "b2d57758abe9bb9345c58e4a") // Nightforce Magmount 34mm ring scope mount => Geissele Super Precision 34mm ring scope mount | **EpicRangeTime-Weapons
        this.duplicateFilterToItem("5aa66a9be5b5b0214e506e89", "67ea8b32e0d7701fc6bfc5bf") // Nightforce Magmount 34mm ring scope mount => Geissele Super Precision 34mm ring scope mount (DDC) | **EpicRangeTime-Weapons
        this.duplicateFilterToItem("5aa66a9be5b5b0214e506e89", "7af1b735539670b26a3fe68b") // Nightforce Magmount 34mm ring scope mount => Reptilia AUS 34mm ring scope mount (FDE) | **EpicRangeTime-Weapons
        this.duplicateFilterToItem("5aa66a9be5b5b0214e506e89", "e3dcf75199f821636a95cb9b") // Nightforce Magmount 34mm ring scope mount => Reptilia AUS 34mm ring scope mount (BLK) | **EpicRangeTime-Weapons

        this.duplicateFilterToItem("5649a2464bdc2d91118b45a8", "5cadd954ae921500103bb3c2") // NcSTAR MPR45 Backup mount => M9A3 Sight Mount rear sight rail
        this.duplicateFilterToItem("5649a2464bdc2d91118b45a8", "56ea7293d2720b8d4b8b45ba") // NcSTAR MPR45 Backup mount => P226 Sight Mount 220-239 rear sight bearing
        this.duplicateFilterToItem("5649a2464bdc2d91118b45a8", "68b9ce4e6ac219f4b866616d") // NcSTAR MPR45 Backup mount => HK MK23 rear sight bearing | **WTT-Armory
        this.duplicateFilterToItem("5649a2464bdc2d91118b45a8", "684374b3ba4ad4561eb645ca") // NcSTAR MPR45 Backup mount => HK UCP rear sight rail | **WTT-Armory

        this.duplicateFilterToItem("5beec8b20db834001961942a", "9d387502b50d1f4b0fb8b0ce") // RPK-16 buffer tube => SAG Folding M4 Stock Adapter | **EpicRangeTime-Weapons
        this.duplicateFilterToItem("5c793fb92e221644f31bfb64", "c084d0bc91c7fa464257d868") // AR-15 Strike Industries Advanced Receiver Extension buffer tube => ZLR GRAU stock tube | **Massivesoft-Guns

        this.duplicateFilterToItem("5cde739cd7f00c0010373bd3", "275dd0d822b1fcaeb831ff87", 1, 1) // M700 AB Arms MOD*X GEN 3 chassis => MDT ESS chassis for Remington 700 long action | **WTT-Armory
        this.duplicateFilterToItem("5bfea6e90db834001b7347f3", "0af5f6a5aa9712e11c733fb9", 2, 2) // Remington Model 700 7.62x51 bolt-action sniper rifle => Remington Model 700 .277 Sig Fury bolt-action sniper rifle | **EpicRangeTime-Weapons

        for (const slot of [0, 1, 3]) {
            this.duplicateFilterToItem("5fbcc1d9016cce60e8341ab3", "f546b7974a7dd485d05db42e", slot, slot) // SIG MCX VIRTUS 5.56x45mm Assault Rifle (GRY) | **SIG_MCX_VIRTUS
            this.duplicateFilterToItem("5fbcc1d9016cce60e8341ab3", "0ede740e6e16c60f8c610c58", slot, slot) // SIG MCX VIRTUS .300 Blackout Assault rifle (BK) | **SIG_MCX_VIRTUS
        }

        this.duplicateItemParentFilterToItem("5c06595c0db834001a66af6c", "5b7be47f5acfc400170e2dd2") // L3Harris LA-5B/PEQ tactical device + Magpul M-LOK 2.5 inch rail
        this.duplicateItemParentFilterToItem("57ac965c24597706be5f975c", "5c064c400db834001d23f468") // ELCAN SpecterDR 1x/4x scope + LaRue LT101 QD Tactical Picatinny Riser mount

        this.duplicateItemParentFilterToItem("57cffb66245977632f391a99", "5c9a07572e221644f31c4b32") // Magpul M-LOK AFG tactical foregrip (Black) + AK Magpul Zhukov-U handguard (Black)

        this.addItemsToFilter(verticalForegrips, "5b7be47f5acfc400170e2dd2") // Magpul M-LOK 2.5 inch rail

        this.removeItemFromAllItems("5710af4f0b51b3e3ef9f3a45") // Lancer L5AWM 5.56x45 30rounds AR-15 magazine | **SIG_MCX_VIRTUS
        this.removeItemFromAllItems("5710af4f0b51b3e3ef9f3a48") // Lancer L5AWM 5.56x45 30rounds transparentcy AR-15 magazine | **SIG_MCX_VIRTUS
        this.removeItemFromAllItems("5710af4f0b51b3e3ef9f3a50") // Lancer L5AWM 5.56x45 30rounds AR-15 magazine black | **SIG_MCX_VIRTUS
        this.removeItemFromAllItems("672e2e75071e71f8e4a59286") // Wilcox tactical device | **MoxoPixel-TacticalGearComponent
        this.removeItemFromAllItems("672e2e75f2da844c65b50d6a") // Wilcox tactical device (Black) | **MoxoPixel-TacticalGearComponent

        this.removeItemFromAllItems("683997f125039545c12878e9") // AR-10 7.62x51 Lancer L7AWM 20-round magazine (Black) | **Echoes-of-Tarkov---Requisitions
        this.removeItemFromAllItems("683998905b1e1abba12906fa") // AR-10 7.62x51 Lancer L7AWM 20-round magazine (OD) | **Echoes-of-Tarkov---Requisitions
        this.removeItemFromAllItems("683998a2a3d4391d033bfd14") // AR-10 7.62x51 Lancer L7AWM 25-round magazine (Black) | **Echoes-of-Tarkov---Requisitions
        this.removeItemFromAllItems("683998dc60787632112a564b") // AR-10 7.62x51 Lancer L7AWM 25-round magazine (OD) | **Echoes-of-Tarkov---Requisitions

        this.removeItemFromAllItems("672e2e755ab53b635a4d4f39") // Trijicon MRO Reflex Sight | **MoxoPixel-TacticalGearComponent

        this.removeItemFromAllItems("5b99a88f9f815fdacb53e988") // AR-15 B5 Systems Type 22 Pistol Grip | **EpicRangeTime-Weapons

        for (const id of [
            // "5448f39d4bdc2d0a728b4568", // MedKit
            // "5448f3ac4bdc2dce718b4569", // Medical Item
            "5d02797c86f774203f38e30a", // Surv12 field surgical kit
            "5d02778e86f774203e7dedbe" // CMS surgical kit
        ]) {
            if (this.items[id]) {
                this.addItemToSpecialSlotsFilter(id)
                this.items[id]._props.Slots = []
                this.items[id]._props.DiscardLimit = -1
            }
        }

        // Make shotguns' spread realistic
        for (const itemId in this.items)
            if (this.items[itemId]._parent == "5447b6094bdc2dc3278b4567") { //Shotgun (parent)
                // this.items[itemId]._props.Slots[slot].
                let hasBarrel=false
                for (const slot of this.items[itemId]._props.Slots) {
                    if (slot["_name"] == "mod_barrel") {
                        for (const barrelId of slot._props.filters[0].Filter)
                            this.items[barrelId]._props.Accuracy = (this.items[barrelId]._props.Accuracy || 0) + 50
                        break
                    }
                }
                if (!hasBarrel) {
                    this.items[itemId]._props.CenterOfImpact /= 1.75
                    this.items[itemId]._props.shotgunDispersion /= 1.75
                    this.items[itemId]._props.ShotgunDispersion /= 1.75
                }
                this.logger.info(`${this.modName} Updated shotgun: ${this.fetchItemShortName(itemId)}`)
            }

        this.items["8ba3e8781a976de83ca7e6e4"]._props.Accuracy = 25 // AKS-74U 5.45x39 Bulgarian style flash hider | **EpicRangeTime-Weapons

        this.items["633ec6ee025b096d320a3b15"]._props.Accuracy = 25 // RSh-12 12.7x55 5-round cylinder

        this.items["5a78813bc5856700186c4abe"]._props.Ergonomics = 25 // M870 Magpul SGA polymer stock

        this.items["588226d124597767ad33f787"]._props.Ergonomics = 8 // Magpul AFG tactical foregrip (Black)
        this.items["588226d124597767ad33f787"]._props.Recoil = -3
        this.items["588226dd24597767ad33f789"]._props.Ergonomics = 8 // Magpul AFG tactical foregrip (FDE)
        this.items["588226dd24597767ad33f789"]._props.Recoil = -3
        this.items["588226ef24597767af46e39c"]._props.Ergonomics = 8 // Magpul AFG tactical foregrip (Olive Drab)
        this.items["588226ef24597767af46e39c"]._props.Recoil = -3
        this.items["588226e62459776e3e094af7"]._props.Ergonomics = 8 // Magpul AFG tactical foregrip (Forest Green)
        this.items["588226e62459776e3e094af7"]._props.Recoil = -3

        this.items["5d1c702ad7ad1a632267f429"]._props.Recoil = -60 // Glock FAB Defense GLR - 17 stock

        this.items["68c59d1dbab700bb310485c4"]._props.Ergonomics = 10 // Geissele GFR stock | **Eco-Attachment Emporium
        this.items["68c59d1dbab700bb310485c4"]._props.Recoil = -24
        this.items["68b1e5ef72ad20d8b10e7ceb"]._props.Ergonomics = 10 // Geissele GFR stock (FDE) | **Eco-Attachment Emporium
        this.items["68b1e5ef72ad20d8b10e7ceb"]._props.Recoil = -24

        this.items["5b2389515acfc4771e1be0c0"]._props.ExtraSizeUp = 0 // Burris AR-P.E.P.R. 30mm ring scope mount
        this.items["5a37ca54c4a282000d72296a"]._props.ExtraSizeUp = 0 // JP Enterprises Flat-Top 30mm ring scope mount

        for (const pistolGrip of [
            "68260152bf9583fe2cd70a42", // Die Free Kung Fu AR-15 pistol grip | **Echoes-of-Tarkov---Requisitions
            "68261803baf2cffc81f2d5eb", // Die Free Kung Fu AR-15 pistol grip (FDE) | **Echoes-of-Tarkov---Requisitions
            "6826181fad2b06c46f7e22a8", // Die Free Kung Fu AR-15 pistol grip (Green) | **Echoes-of-Tarkov---Requisitions
            "4de0d40a43a9c998bf67b5ba", // AR-15 Hogue Vertical Polymer Pistol Grip (Black) | **EpicRangeTime-Weapons
            "2d155520c360cd846fdde152", // AR-15 Hogue Vertical Polymer Pistol Grip (Blue) | **EpicRangeTime-Weapons
            "602d21ba485acbec2665bb9f", // AR-15 Hogue Vertical Polymer Pistol Grip (FDE) | **EpicRangeTime-Weapons
            "56d6c24af06f25113f43a435", // AR-15 Hogue Vertical Polymer Pistol Grip (OD Green) | **EpicRangeTime-Weapons
            "b153f5e0bc943eeb4acd66f9", // AR-15 Hogue Vertical Polymer Pistol Grip (Grey) | **EpicRangeTime-Weapons
            "434af4aec8fa2e4790f0f45b", // AR-15 Hogue Vertical Polymer Pistol Grip (Pink) | **EpicRangeTime-Weapons
            "46a173acb55a8e6eb3599227", // Daniel Defense pistol grip (Black) | **EpicRangeTime-Weapons
            "5876ae6ee0d1feabe0da00d1", // Daniel Defense pistol grip (Tan) | **EpicRangeTime-Weapons
            "aae72b942199c6bbc2b17ffe", // Daniel Defense pistol grip (Brown) | **EpicRangeTime-Weapons
            "eba1117597f0ae1297470872" // Daniel Defense pistol grip (Gray) | **EpicRangeTime-Weapons
        ]) {
            this.logger.info(`${this.modName} Updated pistol grip: ${this.fetchItemShortName(pistolGrip)}`)
            this.items[pistolGrip]._props.Ergonomics = 14
        }

        this.logger.info(`${this.modName} Added ${this.addedItems} items to slots!`)

        //clear all conflicts
        // for (const itemId in this.items) {
        //     this.items[itemId]._props.ConflictingItems = []
        // }
        this.items["68e257fb2a8dbe0b9903bb2c"]._props.ConflictingItems = this.items["68dd9032a83c8f7ea2083f44"]._props.ConflictingItems // Zenit Sport-4 Handguard <- Zenit Sport Gas Block | **Eco-Attachment Emporium
        this.items["68e257fb2a8dbe0b9903bb2d"]._props.ConflictingItems = this.items["68dd9032a83c8f7ea2083f44"]._props.ConflictingItems // Zenit Sport-4 Handguard (FDE) <- Zenit Sport Gas Block | **Eco-Attachment Emporium

        let conflictingItemIds = [
            "befd7a2bbc07793f73133f2c", // Unity Tactical FAST LPVO 30mm ring scope mount
            "b2d57758abe9bb9345c58e4a", // Geissele Super Precision 34mm ring scope mount
            "67ea8b32e0d7701fc6bfc5bf", // Geissele Super Precision 34mm ring scope mount (DDC)
            "55d5f46a4bdc2d1b198b4567", // AR-15 Colt A2 rear sight
            "5a34fbadc4a28200741e230a", // AR-10 JP Enterprises Gas System-6
            "5d00ef6dd7ad1a0940739b16", // AR-10 Noveske SWS N6 Split handguard
            "68dd9032a83c8f7ea2083f44", // Zenit Sport Gas Block | **Eco-Attachment Emporium
            "68dd9032a83c8f7ea2083f45", // Zenit B-33 with tight rivets | **Eco-Attachment Emporium
            "68dd9032a83c8f7ea2083f46", // Zenit B-33 with tight rivets (FDE) | **Eco-Attachment Emporium
            "e76f8cc1a9991402c3577669", // Mk47 254mm 9x39 barrel | **EpicRangeTime-Weapons
            "807cce3153fd6d07fa931fa1", // SR-25 7.62x51 11.5 inch barrel | **EpicRangeTime-Weapons
            "9ecd437c07472b3eac377f31", // AR-10 Knights Armament 12.25 inch Free Float RAS handguard | **EpicRangeTime-Weapons
            "f5e580d2d78aee1a68978f70", // AR-10 Midwest Industries 308 Combat Rail 12.625 inch M-LOK handguard | **EpicRangeTime-Weapon
            "275def25d1abe9b101511271", // AR-15 Scalarworks PEAK rear sight | **EpicRangeTime-Weapons
            "7ca248803b89788492384ba2", // Eotech EXPS3 with G33 | **EpicRangeTime-Weapons
            "2e31bdb165e6f6f7ac19b0d8", // Leupold LCO with G33 | **EpicRangeTime-Weapons
            "22345a1c542354f86796efda", // Vortex UH-1 with G33 | **EpicRangeTime-Weapons
            "0377e32842c4024a423c472e", // SIG Sauer ROMEO8T with G33 | **EpicRangeTime-Weapons
            "41e97223a2ad6374a096ae14", // Eotech EXPS3 with Unity FTC (FDE) | **EpicRangeTime-Weapons
            "8d9e9ff3020f92eb5fc46680", // Leupold LCO with Unity FTC (Black) | **EpicRangeTime-Weapons
            "a5c171496c1870f205a3c972", // Vortex UH-1 with Unity FTC (Black) | **EpicRangeTime-Weapons
            "81fb194d053a4ccedce3782d", // SIG Sauer ROMEO8T with Unity FTC (Black) | **EpicRangeTime-Weapons
            "08940f5c853aa6acf4049bc2" // Aimpoint Micro T-1 with Unity FTC (Black) | **EpicRangeTime-Weapons
        ]
        for (const conflictingItemId of conflictingItemIds) {
            this.items[conflictingItemId]._props.ConflictingItems = []
            this.logger.info(`${this.modName} cleared conflicts: ${this.fetchItemShortName(conflictingItemId)}`)
        }

        this.logger.logWithColor(`${this.modName} Adjustments: Loading complete.`, LogTextColor.GREEN)
    }
}

module.exports = { mod: new Mod() }