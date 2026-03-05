import {BoxShopDatabase} from "../database/BoxShopDatabase";
import {FileReader} from "../file/FileReader";

export class BoxShop{

	public static coolDownMap: Set<string> = new Set<string>();
	public static doingMap: Map<string, string> = new Map();

	public static init(){
		colorLog("green", "拓展功能 箱子商店 已启用");

		// 爆炸破坏
		mc.listen("onBlockExploded", (block, from) => {
			if (block.type != "minecraft:chest") return true;
			const formatPos = `${block.pos.x},${block.pos.y},${block.pos.z}`;
			const shops = BoxShopDatabase.getAllShops(undefined);
			const res = shops.find(shop => shop[2] === formatPos);
			if (!res || res.length == 0){
				return true;
			} else {
				const blockNBT = block.getNbt();
				mc.setBlock(block.pos, blockNBT);
				return true;
			}
		});

		// 防止破坏
		mc.listen("onDestroyBlock", (player, block) => {
			if (block.type != "minecraft:chest") return true;
			const formatPos = `${block.pos.x},${block.pos.y},${block.pos.z}`;
			const info = this.checkShop(player.xuid,formatPos);
			if (!info.isShop) return true;
			if (info.isShop && !info.isMaster){
				player.sendText(`无权破坏箱子商店 ${info.name}`, TextMessageType.tip);
				return false;
			} else if (info.isShop && info.isMaster){
				const initItems = BoxShopDatabase.getAllItems(info.id!);
				if (initItems){
					initItems.forEach(i => {
						this.giveItems(player, i, i[6] as number);
						BoxShopDatabase.deleteItems(info.id!, i[0]);
					});
				}
				BoxShopDatabase.deleteShop(player.xuid, block.pos);
				player.sendText(`已删除商店 ${info.name} 所有商品已返还`, TextMessageType.tip);
				return true;
			}
		});

		mc.listen("onOpenContainer", (player, block) => {
			if (this.coolDownMap.has(player.xuid)) return false;
			this.coolDownMap.add(player.xuid);
			if (block.type != "minecraft:chest"){
				this.coolDownMap.delete(player.xuid);
				return true;
			}
			const mainHandItem = player.getHand();
			const formatPos = `${block.pos.x},${block.pos.y},${block.pos.z}`;
			if (this.doingMap.has(formatPos)){
				const otherPlayer = mc.getPlayer(this.doingMap.get(formatPos)!);
				player.sendText(`${otherPlayer.realName} 正在对该箱子进行操作`, TextMessageType.tip);
				return false;
			}
			const info = this.checkShop(player.xuid, formatPos);

			// 正常打开箱子
			if (mainHandItem.type != "minecraft:stick" && !info.isShop){
				this.coolDownMap.delete(player.xuid);
				return true;
			}

			// 创建商店
			if (mainHandItem.type == "minecraft:stick" && !info.isShop) {
				this.doingMap.set(formatPos, player.xuid);
				if (!block.getContainer().isEmpty()){
					this.doingMap.delete(formatPos);
					this.coolDownMap.delete(player.xuid);
					player.sendText(`${Format.Red}创建商店失败，请清空箱子后重试${Format.Clear}`, TextMessageType.tip);
					return false;
				}
				this.createShopGUI(player, block.pos); // TODO:此方法内如果操作完毕，一定一定要清除doingMap和coolDownMap的记录!!!!!!!!!
				return false;
			}

			// 店主/顾客打开GUI
			if (info.isShop && info.isMaster){
				this.doingMap.set(formatPos, player.xuid);
				this.manageShopGUI(player, block.pos); // TODO:此方法内如果操作完毕，一定一定要清除doingMap和coolDownMap的记录!!!!!!!!!
				return false;
			} else if (info.isShop && !info.isMaster){
				this.doingMap.set(formatPos, player.xuid);
				this.viewShopGUI(player, block.pos, info.id!); // TODO:此方法内如果操作完毕，一定一定要清除doingMap和coolDownMap的记录!!!!!!!!!
				return false;
			}
		});
	}

	// 检查是否为商店（返回信息组）
	public static checkShop(xuid: string | undefined, formatPos: string): {
		isShop: boolean,
		isMaster: boolean,
		name: null | string,
		id: number | null
	}{
		const shops = BoxShopDatabase.getAllShops(undefined);
		let isShop = false;
		let isMaster = false;
		let name = null;
		let id = null;
		if (shops){
			for (const i of shops){
				if (i[2] === formatPos){
					isShop = true;
					name = i[3] as string;
					isMaster = i[1] === xuid;
					id = i[0];
					break;
				}
			}
		}
		return {
			isShop: isShop,
			isMaster: isMaster,
			name: name,
			id: id
		}
	}

	// 创建商店GUI
	public static createShopGUI(player: Player, pos: IntPos){
		const formatPos = `${pos.x},${pos.y},${pos.z}`;
		const gui = mc.newSimpleForm()
			.setTitle(`${Format.LightPurple}创建箱子商店${Format.Clear}`)
			.setContent(`确定在 X-${pos.x} Y-${pos.y} Z-${pos.z} 创建箱子商店吗?`)
			.addDivider()
			.addButton("确定")
			.addButton("取消");
		player.sendForm(gui, (pl, i) => {
			if (i == null || i == 1) {
				this.coolDownMap.delete(pl.xuid);
				this.doingMap.delete(formatPos);
				return;
			}
			const enterNameGUI = mc.newCustomForm()
				.setTitle("创建")
				.addInput("请输入商店名称以创建商店", "名称")
				.addDivider()
				.setSubmitButton("创建(输入框留空则取消)");
			pl.sendForm(enterNameGUI, (p, data) => {
				if (!data || data.length == 0|| !data?.[0]){
					this.coolDownMap.delete(p.xuid);
					this.doingMap.delete(formatPos);
					return;
				}
				const res = BoxShopDatabase.createShop(p.xuid, pos, data[0] as string, p.realName);
				if (res){
					p.sendText(`成功创建商店 ${data[0]}`, TextMessageType.tip);
				} else {
					p.sendText(`创建商店 ${data[0]} 失败`, TextMessageType.tip);
				}
				this.doingMap.delete(formatPos);
				this.coolDownMap.delete(p.xuid);
				return;
			});
		});
	}

	// 管理商店GUI
	public static manageShopGUI(player: Player, pos: IntPos){
		const info = BoxShopDatabase.getShop(player.xuid, `${pos.x},${pos.y},${pos.z}`)[0];
		const gui = mc.newSimpleForm()
			.setTitle("箱子商店")
			.setContent(`商店名: ${info[3]}\n${Format.Clear}商店位置: ${info[2]}`)
			.addDivider()
			.addButton("上架物品")
			.addButton("下架商品")
			.addButton("补货")
			.addButton("改价")
			.addButton("取消");
		player.sendForm(gui, (pl, i) => {
			if (i == null || i == 4){
				this.coolDownMap.delete(pl.xuid);
				this.doingMap.delete(`${pos.x},${pos.y},${pos.z}`);
				return;
			}
			switch (i){
				case 0:
					this.upItems(pl, pos, info[3], parseInt(info[0]));
					break;
				case 1:
					this.downItems(pl, pos, parseInt(info[0]));
					break;
				case 2:
					this.addItems(pl, pos, parseInt(info[0]));
					break;
				case 3:
					this.changePrice(pl, pos, parseInt(info[0]));
					break;
			}
		});
	}

	// 上架物品GUI
	public static upItems(player: Player, pos: IntPos, name: string, shopId: number){
		let items = BoxShopDatabase.getAllItems(shopId);
		if (!items) items = [];
		const shopItemsCount = items.length;
		if (shopItemsCount == FileReader.configs.get("box_shop_max_item")){
			this.doingMap.delete(`${pos.x},${pos.y},${pos.z}`);
			this.coolDownMap.delete(player.xuid);
			player.sendText(`${Format.Red}单个商店在售的物品种类数量不可超过${Format.Clear}${Format.LightPurple}${FileReader.configs.get("box_shop_max_item")}种${Format.Clear}`);
			return;
		}
		const gui = mc.newSimpleForm()
			.setTitle("上架物品")
			.setContent(`上架商店: ${name}\n${Format.Gold}点击下方物品进入上架设置${Format.Clear}`)
			.addDivider()
			.addButton("返回上一层")
			.addDivider();
		const itemsBeforeFilter = player.getInventory().getAllItems();
		const itemArr: Item[] = [];
		itemsBeforeFilter.forEach((e, i) => {
			if (e.count != 0){
				itemArr.push(e);
				gui.addButton(`槽位${i} —— ${e.name}`);
			}
		});
		player.sendForm(gui, (pl, i) => {
			if (i == null){
				this.coolDownMap.delete(pl.xuid);
				this.doingMap.delete(`${pos.x},${pos.y},${pos.z}`);
				return;
			} else if (i == 0){
				this.manageShopGUI(pl, pos);
				return;
			} else {
				const targetItem = itemArr[i - 1];
				let count: number = 0;
				itemArr.forEach(e => {
					if (e.name == targetItem.name && e.getNbt().toSNBT() === targetItem.getNbt().toSNBT()){
						count += e.count;
					}
				});
				const setItemGUI = mc.newCustomForm()
					.setTitle("设置上架物品")
					.addLabel(`上架物品: ${targetItem.name}`)
					.addLabel(`物品NBT: ${Format.LightPurple}${targetItem.getNbt().toSNBT()}${Format.Clear}`)
					.addDivider()
					.addInput("请输入物品介绍", "不可为空", "默认物品介绍~")
					.addInput("请输入商品价格", `范围:${FileReader.configs.get("box_shop_min_price")}-${FileReader.configs.get("box_shop_max_price")}`)
					.addSlider("请选择上架数量", 1, count, 1, 1)
					.addSwitch("勾选此项则退出表单")
					.setSubmitButton("上架");
				pl.sendForm(setItemGUI, (p, data) => {
					if (!data || data?.length == 0 || data[6]){
						this.coolDownMap.delete(p.xuid);
						this.doingMap.delete(`${pos.x},${pos.y},${pos.z}`);
						return;
					} else {
						let price:number = 0;
						try{
							price = parseInt(data[4] as string);
							if (!price) throw new Error();
						} catch (e) {
							this.reset(p, `${pos.x},${pos.y},${pos.z}`);
							p.sendText(`${Format.Red}请输入合法且正确的数字!${Format.Clear}`, TextMessageType.tip)
							return;
						}
						if (price < FileReader.configs.get("box_shop_min_price") || price > FileReader.configs.get("box_shop_max_price")){
							this.reset(p, `${pos.x},${pos.y},${pos.z}`);
							p.sendText(`${Format.Red}价格不符合服务器的定价范围!${Format.Clear}`, TextMessageType.tip);
							return;
						}
						BoxShopDatabase.putOnItems(targetItem.name, targetItem.getNbt().toSNBT(), data[5] as number, price, data[3] as string, shopId);
						let removeCount = data[5] as number;
						p.getInventory().getAllItems().forEach((e, i) => {
							if (removeCount == 0 || e.name != targetItem.name || e.id != targetItem.id || targetItem.type != e.type || e.aux != targetItem.aux) return;
							if (e.count <= removeCount) {
								p.getInventory().removeItem(i, e.count);
								p.refreshItems();
								removeCount -= e.count;
							} else if (e.count > removeCount){
								p.getInventory().removeItem(i, removeCount);
								p.refreshItems();
								removeCount = 0;
							}
						});
						this.coolDownMap.delete(p.xuid);
						this.doingMap.delete(`${pos.x},${pos.y},${pos.z}`);
						p.refreshItems();
						p.sendText(`成功向商店 ${name} 上架了 ${targetItem.name}*${data[5]}`, TextMessageType.tip);
						return;
					}
				});
			}
		});
	}

	// 下架商品
	public static downItems(player: Player, pos: IntPos, shopId: number){
		const formatPos = `${pos.x},${pos.y},${pos.z}`;
		let items = BoxShopDatabase.getAllItems(shopId);
		if (!items) items = [];
		if (items.length == 0){
			this.coolDownMap.delete(player.xuid);
			this.doingMap.delete(formatPos);
			player.sendText(`${Format.Red}暂无在售商品${Format.Clear}`, TextMessageType.tip);
			return;
		}
		const gui = mc.newSimpleForm()
			.setTitle("下架商品")
			.setContent("点击下方的商品进行下架")
			.addDivider()
			.addButton("返回上一层")
		items.forEach(e => {
			gui.addDivider()
				.addLabel(`商品名: ${e[2]}`)
				.addLabel(`商品介绍: ${e[5]}`)
				.addLabel(`商品库存: ${e[6]}`)
				.addLabel(`商品价格: ${e[4]}`)
				.addButton("下架");
		});
		player.sendForm(gui, (pl, i) => {
			if (i == null){
				this.coolDownMap.delete(pl.xuid);
				this.doingMap.delete(formatPos);
				return;
			} else if (i == 0){
				this.manageShopGUI(pl, pos);
				return;
			} else {
				const item = items[i - 1];
				this.giveItems(pl, item, item[6]);
				this.coolDownMap.delete(pl.xuid);
				this.doingMap.delete(formatPos);
				BoxShopDatabase.deleteItems(shopId, item[0]);
				pl.sendText(`成功下架商品 ${item[2]}*${item[6]}`, TextMessageType.tip);
				return;
			}
		});
	}

	// 补货
	public static addItems(player: Player, pos: IntPos, shopId: number){
		const formatPos = `${pos.x},${pos.y},${pos.z}`;
		let items = BoxShopDatabase.getAllItems(shopId);
		if (!items) items = [];
		if (items.length == 0){
			this.coolDownMap.delete(player.xuid);
			this.doingMap.delete(formatPos);
			player.sendText(`${Format.Red}暂无在售商品${Format.Clear}`, TextMessageType.tip);
			return;
		}
		const gui = mc.newSimpleForm()
			.setTitle("补货")
			.setContent("点击下方按钮对某一商品进行货物补充")
			.addDivider()
			.addButton("返回上一层")
		items.forEach(e => {
			gui.addDivider()
				.addLabel(`商品名: ${e[2]}`)
				.addLabel(`商品介绍: ${e[5]}`)
				.addLabel(`商品库存: ${e[6]}`)
				.addLabel(`商品价格: ${e[4]}`)
				.addButton("补货");
		});
		player.sendForm(gui, (pl, i) => {
			if (i == null){
				this.reset(pl, formatPos);
				return;
			} else if (i == 0){
				this.manageShopGUI(pl, pos);
				return;
			} else {
				const targetItem = items[i - 1];
				const itemStack = mc.newItem(NBT.parseSNBT(targetItem[3])!)!;
				let count = 0;
				const bag = pl.getInventory();
				bag.getAllItems().forEach(e => {
					if (e.name == itemStack.name && e.id == itemStack.id && itemStack.type == e.type && e.aux == itemStack.aux){
						count += e.count;
					}
				});
				if (count == 0){
					this.reset(pl, formatPos);
					pl.sendText(`${Format.Red}背包内无匹配此商品的物品可进行补货${Format.Clear}`, TextMessageType.tip);
					return;
				}
				const addGUI = mc.newCustomForm()
					.setTitle(`补货 - ${targetItem[2]}`)
					.addLabel("滑动下方滑块进行补货数量选择")
					.addSlider("补货数量", 1, count, 1)
					.addSwitch("打开此开关则取消表单")
					.addDivider()
					.setSubmitButton("提交补货");
				pl.sendForm(addGUI, (p, data) => {
					if (!data || data[2]){
						this.reset(p, formatPos);
						return;
					}
					let removeCount = data[1] as number;
					p.getInventory().getAllItems().forEach((e, i) => {
						if (removeCount == 0 || e.name != itemStack.name || e.id != itemStack.id || itemStack.type != e.type || e.aux != itemStack.aux) return;
						if (e.count <= removeCount) {
							p.getInventory().removeItem(i, e.count);
							p.refreshItems();
							removeCount -= e.count;
						} else if (e.count > removeCount){
							p.getInventory().removeItem(i, removeCount);
							p.refreshItems();
							removeCount = 0;
						}
					});
					BoxShopDatabase.restock(targetItem[0], data[1] as number, shopId);
					this.reset(p, formatPos);
					p.sendText(`成功补充 ${targetItem[2]}*${data[1]}`, TextMessageType.tip);
					return;
				});
			}
		});
	}

	// 改价
	public static changePrice(player: Player, pos: IntPos, shopId: number){
		const formatPos = `${pos.x},${pos.y},${pos.z}`;
		let items = BoxShopDatabase.getAllItems(shopId);
		if (!items) items = [];
		if (items.length == 0){
			this.reset(player, formatPos);
			player.sendText(`${Format.Red}暂无在售商品${Format.Clear}`, TextMessageType.tip);
			return;
		}
		const gui = mc.newSimpleForm()
			.setTitle("改价")
			.setContent("点击下方按钮为某一商品更改价格")
			.addDivider()
			.addButton("返回上一层");
		items.forEach(e => {
			gui.addDivider()
				.addLabel(`商品名: ${e[2]}`)
				.addLabel(`商品介绍: ${e[5]}`)
				.addLabel(`商品库存: ${e[6]}`)
				.addLabel(`商品价格: ${e[4]}`)
				.addButton("改价");
		});
		player.sendForm(gui, (pl, i) => {
			if (i == null){
				this.reset(pl, formatPos);
				return;
			} else if (i == 0){
				this.manageShopGUI(pl, pos);
				return;
			} else {
				const targetItem = items[i - 1];
				const changePriceGUI = mc.newCustomForm()
					.setTitle("改价")
					.addInput("请输入新的价格", `范围:${FileReader.configs.get("box_shop_min_price")}-${FileReader.configs.get("box_shop_max_price")}`)
					.addSwitch("打开此开关则取消表单")
					.addDivider()
					.setSubmitButton("提交新价格");
				pl.sendForm(changePriceGUI, (p, data) => {
					if (!data || data[1]){
						this.reset(p, formatPos);
						return;
					} else {
						let newPrice: number;
						try{
							newPrice = parseInt(data[0] as string);
							if (!newPrice) throw new Error();
						} catch (e) {
							this.reset(p, formatPos);
							p.sendText(`${Format.Red}请输入合法且正确的数字!${Format.Clear}`, TextMessageType.tip)
							return;
						}
						if (newPrice < FileReader.configs.get("box_shop_min_price") || newPrice > FileReader.configs.get("box_shop_max_price")){
							this.reset(p, formatPos);
							p.sendText(`${Format.Red}价格不符合服务器的定价范围!${Format.Clear}`, TextMessageType.tip);
							return;
						}
						BoxShopDatabase.changePrice(shopId, targetItem[0], newPrice);
						this.reset(p, formatPos);
						p.sendText(`成功将 ${targetItem[2]} 的价格从 ${targetItem[4]} 更改为 ${newPrice}`, TextMessageType.tip);
						return;
					}
				});
			}
		});
	}

	// 访问商店GUI
	public static viewShopGUI(player: Player, pos: IntPos, shopId: number){
		const formatPos = `${pos.x},${pos.y},${pos.z}`;
		const res = BoxShopDatabase.getAllShops(undefined).find(shop => shop[0] === shopId);
		if (!res) {
			this.reset(player, formatPos);
			player.sendText(`${Format.Red}未知原因导致获取商店失败${Format.Clear}`);
			return;
		}
		let allItems = BoxShopDatabase.getAllItems(res[0]);
		if (!allItems) allItems = [];
		const gui = mc.newSimpleForm()
			.setTitle(`${Format.LightPurple}箱子商店 - ${res[3]}${Format.Clear}`)
			.addLabel(`${Format.Gold}商店名: ${res[3]}${Format.Clear}`)
			.addLabel(`${Format.Yellow}店主: ${res[4]}${Format.Clear}`)
			.addLabel(`${Format.LightPurple}商店坐标: ${res[2]}${Format.Clear}`)
			.addLabel(`${Format.Blue}店内商品种类: ${allItems.length}种${Format.Clear}`)
			.addLabel(`${Format.Bold}点击下方按钮进行对应操作${Format.Clear}`)
			.addDivider()
			.addButton("购买商品")
			.addButton("取消");
		player.sendForm(gui, (pl, i) => {
			if (i == null || i == 1){
				this.reset(pl, formatPos);
				return;
			} else if (i == 0){
				const itemsGUI = mc.newSimpleForm()
					.setTitle("选择商品")
					.addButton("返回上一层")
				allItems.forEach(e => {
					itemsGUI.addDivider()
						.addLabel(`商品名: ${e[2]}`)
						.addLabel(`商品介绍: ${e[5]}`)
						.addLabel(`商品库存: ${e[6]}`)
						.addLabel(`商品价格: ${e[4]}`)
						.addButton("购买");
				});
				pl.sendForm(itemsGUI, (p, index) => {
					if (index == null){
						this.reset(p, formatPos);
						return;
					} else if (index == 0){
						this.viewShopGUI(p, pos, shopId);
						return;
					} else {
						const targetItem = allItems[index - 1];
						if (targetItem[6] <= 0){
							this.reset(p, formatPos);
							p.sendText(`${Format.Red}该商品暂时无货${Format.Clear}`, TextMessageType.tip);
							return;
						}
						this.setCount(p, targetItem, shopId, pos, formatPos, res);
						return;
					}
				});
			}
		});
	}

	// 设置购买数量
	public static setCount(player: Player, item: any[], shopId: number, pos: IntPos, formatPos: string, shop: any[]){
		const gui = mc.newCustomForm()
			.setTitle("购买数量")
			.addLabel(`商品库存: ${Format.Green}${item[6]}${Format.Clear}份`)
			.addInput("请输入购买数量", "最低购买1个哦", "1")
			.addSwitch("打开此开关返回到首页")
			.setSubmitButton("确定");
		player.sendForm(gui, (pl, data) => {
			if (!data){
				this.reset(pl, formatPos);
				return;
			} else if (data[2]){
				this.viewShopGUI(pl, pos, shopId);
				return;
			} else {
				let count;
				try{
					count = parseInt(data[1] as string);
					if (!count) throw new Error();
				} catch (e) {
					this.reset(pl, formatPos);
					pl.sendText(`${Format.Red}请输入合法的数字${Format.Clear}`, TextMessageType.tip);
					return;
				}
				if (count <= 0 || count > item[6]){
					pl.sendText(`${Format.Red}购买个数不合法${Format.Clear}`, TextMessageType.tip);
					this.reset(pl, formatPos);
					return;
				}
				const priceCount = item[4] * count;
				pl.sendModalForm(
					"确认购买",
					`购买 ${Format.LightPurple}${item[2]}${Format.Clear}*${Format.Gold}${count}${Format.Clear}\n${Format.Aqua}共计花费: ${priceCount}${Format.Clear}`,
					"确定",
					"取消",
					(p, d) => {
						if (!d){
							this.reset(p, formatPos);
							return;
						} else {
							if (money.get(p.xuid) < priceCount) {
								this.reset(p, formatPos);
								p.sendText(`${Format.Red}没有足够的经济${Format.Clear}`, TextMessageType.tip);
								return;
							}
							const res = BoxShopDatabase.buy(shopId, item[0], count);
							this.reset(p, formatPos);
							if (res){
								this.giveItems(p, item, count);
								money.reduce(p.xuid, priceCount);
								money.add(shop[1], priceCount);
								p.sendText(`${Format.Green}购买成功!${Format.Clear}`, TextMessageType.tip);
								return;
							} else {
								p.sendText(`${Format.Red}购买相关数据库操作失败!${Format.Clear}`, TextMessageType.tip);
								return;
							}
						}
					}
				);
			}
		});
	}

	// 获取一定数量的物品
	public static giveItems(player: Player,i: any[], count: number){
		const nbt = NBT.parseSNBT(i[3])!;
		const it = mc.newItem(nbt)!;
		if (it.isArmorItem || it.isEnchantingBook || it.isHorseArmorItem || it.isMusicDiscItem || it.isPotionItem || it.isWearableItem || it.type.indexOf("shulker_box") != -1 || (it.type.indexOf("bucket") != -1 && it.type != "minecraft:bucket")){
			for (let c = 0; c < count; c ++){
				nbt.setTag("Count", new NbtByte(1));
				player.giveItem(mc.newItem(nbt)!);
			}
		} else if (it.type == "minecraft:ender_pearl" || it.type == "minecraft:snowball" || it.type == "minecraft:wind_charge" || it.type == "minecraft:bucket" || it.type.indexOf("egg") != -1){
			if (count <= 16){
				nbt.setTag("Count", new NbtByte(count));
				const item = mc.newItem(nbt)!;
				player.giveItem(item);
			} else if (count > 16){
				const countArr: number[] = [];
				if (count % 16 == 0){
					for (let ind = 0; ind < count / 16; ind ++){
						countArr.push(16);
					}
				} else {
					const lost = count % 16;
					for (let ind = 0; ind < (count - lost) / 16; ind ++){
						countArr.push(16);
					}
					countArr.push(lost);
				}
				countArr.forEach(c => {
					nbt.setTag("Count", new NbtByte(c));
					const item = mc.newItem(nbt)!;
					player.giveItem(item);
				});
			}
		} else {
			if (count <= 64){
				nbt.setTag("Count", new NbtByte(count));
				const item = mc.newItem(nbt)!;
				player.giveItem(item);
			} else if (count > 64){
				const countArr: number[] = [];
				if (count % 64 == 0){
					for (let ind = 0; ind < count / 64; ind ++){
						countArr.push(64);
					}
				} else {
					const lost = count % 64;
					for (let ind = 0; ind < (count - lost) / 64; ind ++){
						countArr.push(64);
					}
					countArr.push(lost);
				}
				countArr.forEach(c => {
					nbt.setTag("Count", new NbtByte(c));
					const item = mc.newItem(nbt)!;
					player.giveItem(item);
				});
			}
		}
		player.refreshItems();
	}

	// 初始化状态
	public static reset(player: Player, pos: string){
		this.coolDownMap.delete(player.xuid);
		this.doingMap.delete(pos);
	}

}